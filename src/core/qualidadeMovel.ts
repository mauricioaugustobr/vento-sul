import type { Look, Preset } from './settings.ts';

export type Nivel = Exclude<Preset, 'auto'>;

/** Start with the GPU family when the browser reports it. Safari often
 * returns only "Apple GPU". A missing RAM reading is not a low-memory signal. */
export function qualidadeAutomatica(gpu: string, cores: number, ios = false, memoria?: number): Nivel {
  const g = gpu.toLowerCase().replace(/\(tm\)|™/g, '').replace(/\s+/g, ' ');
  if ((memoria !== undefined && memoria <= 2) || /swiftshader|llvmpipe|software|basic render|mali-?4\d\d/.test(g)) return 'baixa';
  const adreno = /adreno\s*[-:]?\s*(\d{3})/.exec(g);
  const mali = /mali[- ]?g(\d+)/.exec(g);
  if ((adreno && +adreno[1] < 630) || (mali && +mali[1] < 57) || /powervr (ge|rogue ge)/.test(g)) return 'baixa';
  if (cores <= 2 || (memoria !== undefined && memoria <= 4)) return 'media';
  if (ios || /apple/.test(g)) return /apple a(?:[789]|1[01])\b/.test(g) ? 'media' : 'alta';
  if (adreno) {
    const modelo = +adreno[1];
    return modelo >= 730 || modelo === 720 || modelo === 725 ? 'alta' : 'media';
  }
  if (/immortalis|xclipse\s*9|mali[- ]?g(?:7[1-9]\d|925)|adreno\s*[78]xx/.test(g)) return 'alta';
  return 'media';
}

interface Limites {
  linhas: number;
  pixels: number;
  sombra: number;
  distante: number;
  aniso: number;
  vertices: number;
  pessoas: 256 | 512;
}
const limites: Record<Nivel, Limites> = {
  baixa: { linhas: 512, pixels: 620_000, sombra: 768, distante: 0, aniso: 2, vertices: 1_200, pessoas: 256 },
  media: { linhas: 720, pixels: 1_200_000, sombra: 1024, distante: 768, aniso: 4, vertices: 8_200, pessoas: 512 },
  alta:  { linhas: 900, pixels: 1_850_000, sombra: 1536, distante: 1024, aniso: 4, vertices: 18_000, pessoas: 512 },
  ultra: { linhas: 1080, pixels: 2_550_000, sombra: 2048, distante: 1536, aniso: 8, vertices: 48_000, pessoas: 512 },
};
const recuperacao: Limites = { linhas: 400, pixels: 376_000, sombra: 0, distante: 0, aniso: 2, vertices: 1200, pessoas: 256 };

/** Limit the whole frame as well as its short side. A foldable, split screen
 * or ultrawide viewport must not allocate a larger HDR target on rotation. */
export function escalaMovel(nivel: Nivel, leve: number, w: number, h: number, dpr: number) {
  const { linhas, pixels } = leve ? recuperacao : limites[nivel];
  w = Math.max(1, w); h = Math.max(1, h);
  return Math.min(dpr > 0 ? dpr : 1, linhas / Math.min(w, h), Math.sqrt(pixels / (w * h)), 4096 / Math.max(w, h));
}

/** Apply to a private copy of the preset. Limit costly offscreen passes and
 * keep close-up materials, even if the frame rate controller reduces scale. */
export function ajustarMovel(preset: Look, nivel: Nivel, leve: number) {
  const perfil = leve ? recuperacao : limites[nivel];
  const q = preset.q;
  if (leve) {
    nivel = 'baixa';
    q.shq = 0;
    q.bloom = q.ao = 0;
    q.env = false;
  }
  preset.celular = nivel;
  preset.hz = 60;
  const alto = nivel === 'alta' || nivel === 'ultra';
  const baixo = nivel === 'baixa';
  preset.crowd = Math.min(preset.crowd, leve > 1 ? 8 : baixo ? 12 : alto ? 26 : 22);
  preset.cars = Math.min(preset.cars, leve > 1 ? 7 : baixo ? 10 : alto ? 20 : 16);
  // Multisampling a floating point scene plus its depth would require
  // another 48 bytes per pixel on GPUs that expose only four samples.
  q.msaa = 0;
  q.shadow = perfil.sombra;
  q.farShadow = perfil.distante;
  q.sharp = !leve;
  if (nivel === 'media') {
    q.env = true;
    preset.lod = .86;
    preset.plants = .86;
  }
  if (nivel === 'alta') q.ao = 8;
  if (nivel === 'ultra') q.ao = 12;
  return {
    ...perfil, vertices: leve > 1 ? 0 : perfil.vertices,
    detalhe: alto, rostos: alto, folhas: !baixo,
  };
}

/** Keep the costly interiors and the parked fleet in their streaming paths.
 * High improves the silhouettes encountered at street level in every region. */
const rua = new Set(['comum', 'centro', 'escada', 'morro', 'orla', 'torres', 'velha', 'feira']);
export function cenarioCompleto(grupo: string, nivel: Nivel) {
  return nivel === 'ultra' || (nivel !== 'baixa' && grupo === 'flora') ||
    (nivel === 'alta' && (grupo.startsWith('x_') || rua.has(grupo)));
}
