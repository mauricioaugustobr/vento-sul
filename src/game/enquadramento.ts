// Chase cameras use metres and vertical angles. The short side of a phone in
// landscape sees the same subject height as a monitor; extra width shows the
// surroundings. Keep the sides of the subject in frame on narrow viewports.
import { clamp, lerp, sat, smooth } from '../core/math.ts';
import type { NivelCamera, Settings } from '../core/settings.ts';

export function nivelCamera(s: Settings, aBordo: boolean): NivelCamera {
  return aBordo ? s.cameraVeiculo : s.cameraPe;
}

export function proximoNivel(s: Settings, aBordo: boolean) {
  const n = nivelCamera(s, aBordo);
  // A shortcut from an overhead or interior view first restores the selected
  // follow camera. Further presses cycle only the three follow distances.
  const novo: NivelCamera = s.camera !== 'livre' ? n : n === 3 ? 1 : n === 1 ? 2 : 3;
  s.camera = 'livre';
  if (aBordo) s.cameraVeiculo = novo;
  else s.cameraPe = novo;
  return novo;
}

function faixa(n: number, perto: number, medio: number, longe: number) {
  return n < 2 ? lerp(perto, medio, n - 1) : lerp(medio, longe, n - 2);
}

function abertura(n: number, fov: number, perto: number, longe: number, extra: number, minimo = 42) {
  // Shift all three lenses together. Clamping individual angles would merge
  // the two closest views at minimum FOV or reverse the progression on bikes.
  const ajuste = clamp(fov - 62 + extra, minimo - perto, 88 - longe);
  return lerp(perto, longe, (n - 1) / 2) + ajuste;
}

export function aPe(n: number, fov: number, aspecto: number, velocidade: number) {
  const corrida = smooth(3.5, 7.0, velocidade);
  const distancia = faixa(n, 1.56, 2.47, 3.16) * (1 + corrida * .105);
  return {
    distancia: distancia * Math.max(1, .68 / Math.max(.4, aspecto)),
    altura: faixa(n, 1.51, 1.23, 1.56),
    ombro: faixa(n, .46, .395, .335) * clamp(aspecto / (16 / 9), .53, 1.08),
    pitch: faixa(n, -.078, -.12, -.158),
    fov: abertura(n, fov, 50, 60, 3 * corrida),
  };
}

interface Medidas { L: number; W: number; H: number; crank?: unknown }

/** Follow the visible tail, not a constant offset from the vehicle origin.
 * A truck, a coupe and a bike have different targets even at the same zoom. */
export function aBordo(n: number, fov: number, aspecto: number, tipo: string, m: Medidas, velocidade: number, altoMar = false) {
  const { L, W, H } = m;
  const rapida = smooth(10, 58, velocidade);
  const alta = sat((H - 1.75) / .9);
  const retrato = Math.max(1, .96 / Math.max(.4, aspecto));
  let distancia: number, altura: number, pitch: number;
  const moto = tipo === 'moto' && !m.crank;
  let perto = 52, longe = 60;
  if (moto) {
    // Keep the road in sight above the passenger and both wheels below.
    distancia = faixa(n, 3.97, 4.69, 5.8);
    altura = faixa(n, 2.48, 2.72, 2.98);
    pitch = faixa(n, -.41, -.416, -.43);
    perto = 68; longe = 72;
  } else if (tipo === 'barco') {
    distancia = .5 * L + faixa(n, 3.65, 5.05, 6.35) + .4 * Math.max(0, W - 2);
    altura = faixa(n, 1.28, 1.63, 1.95) + (altoMar ? 2 : 0);
    pitch = faixa(n, -.105, -.153, -.215);
  } else if (tipo === 'aviao' || tipo === 'heli') {
    distancia = .5 * L + Math.max(4 + L * .22, W * .43) * faixa(n, .9, 1.23, 1.62);
    altura = faixa(n, 1.5, 1.85, 2.2);
    pitch = faixa(n, -.06, -.1, -.175);
    perto = 56; longe = 64;
  } else {
    perto = 50; longe = 58;
    const largura = clamp(W / 1.84, .9, 1.28);
    distancia = .5 * L + largura * faixa(n, 2.66, 3.07, 3.68) + 1.9 * alta;
    altura = H * faixa(n, .56, .68, .85) + faixa(n, .19, .24, .28) + .74 * alta;
    pitch = faixa(n, -.092, -.122, -.157) - .095 * alta;
  }
  const angulo = abertura(n, fov, perto, longe, 5.5 * rapida, moto ? 66 : 42);
  distancia = (.5 * L + (distancia - .5 * L) * retrato) * (1 + .086 * rapida);
  if (tipo === 'barco') {
    // Keep the width of a broad stern in view even on a narrow upright phone.
    const popa = W / (2 * .92 * Math.max(.4, aspecto) * Math.tan(angulo * Math.PI / 360));
    distancia = Math.max(distancia, .5 * L * Math.cos(pitch) + popa);
  }
  if (moto || tipo === 'carro') {
    // Project the contact patch or tail at rest. Reserve 4% of the frame
    // below it even when the player narrows the lens or drives a tall truck.
    const cos = Math.cos(pitch), sen = -Math.sin(pitch);
    const cauda = L * (moto ? .41 : .5), h = moto ? altura : Math.max(0, altura - .14);
    const piso = (h * cos + cauda * sen) / (.92 * Math.tan(angulo * Math.PI / 360));
    distancia = Math.max(distancia, piso + cauda * cos - h * sen);
  }
  return { distancia, altura, pitch, fov: angulo };
}
