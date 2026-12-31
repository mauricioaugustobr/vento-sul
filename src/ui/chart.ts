// The city drawn as a chart: one large canvas made at start-up and shared by the minimap and the full map.
import { clamp, sat, type V2 } from '../core/math.ts';
import { tr, type Txt } from '../core/i18n.ts';
import type { Game } from '../game/game.ts';
import { PREFABS } from '../world/layout.ts';
import { AMANHA } from '../world/amanha.ts';
import { BAIRROS_NOVOS } from '../world/telmo.ts';
import { CELL, N, SIZE, X0, Z0, CIDADE, coastline } from '../world/map.ts';

export const INK = { sea: '#1b5a6b', deep: '#123f4d', land: '#5d7a63', sand: '#d8c490', block: '#7d8d86', green: '#5e9468', build: '#a9b5ad', road: '#eef3ec', edge: '#24414a', rod: '#ffcf8a', dirt: '#c9ab78', pier: '#b28d63', route: '#ff6f2c', way: '#ffc83d' };
const NOMES_ST: [number, number, Txt][] = [[740, 40, ['Orla Dourada', 'Orla Dourada', 'Orla Dourada']], [370, 35, ['Centro Novo', 'Centro Novo', 'Centro Novo']], [155, 385, ['Cidade Velha', 'Old Town', 'Ciudad Vieja']], [-350, -100, ['Morro da Candeia', 'Candeia Hill', 'Cerro Candeia']], [60, 560, ['Cais do Norte', 'North Docks', 'Muelle Norte']], [270, -850, ['Campo dos Ventos', 'Windfield Airfield', 'Campo de los Vientos']], [-520, 470, ['Mangue Velho', 'Old Mangrove', 'Manglar Viejo']], [-930, 60, ['Serra do Salitre', 'Salitre Range', 'Sierra del Salitre']], [-900, 850, ['Ponta do Farol', 'Lighthouse Point', 'Punta del Faro']], [640, 960, ['Ilha do Forte', 'Fort Island', 'Isla del Fuerte']], [640, 540, ['Marina', 'Marina', 'Marina']], [380, -450, ['Vila das Dunas', 'Dune Village', 'Villa de las Dunas']], [-560, -120, ['Sertãozinho', 'Sertãozinho', 'Sertãozinho']]];

for (const { x, z, nome } of BAIRROS_NOVOS) NOMES_ST.push([x, z, [nome, nome, nome]]);

/** Names of the districts on the map. */
export const nomes = (): [number, number, Txt][] => (CIDADE.id === 'saotelmo' ? NOMES_ST : CIDADE.zonas.map((z) => [z.x, z.z, [z.nome, z.nome, z.nome]]));
export class Chart {
  /** pixels per metre */ k: number; cv: HTMLCanvasElement;
  constructor(g: Pick<Game, 'net' | 'ter' | 'lay'>, k = 0.8) {
    // Limit the backing canvas on mobile while keeping the same world-to-pixel transform.
    const W = Math.min(Math.round(SIZE * k), k <= 0.5 ? 1792 : 3072); this.k = k = W / SIZE; const cv = (this.cv = document.createElement('canvas')); cv.width = cv.height = W; const c = cv.getContext('2d')!, X = (x: number) => (x - X0) * k, Z = (z: number) => (z - Z0) * k, path = (p: V2[], shut = true) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(X(q[0]), Z(q[1])) : c.moveTo(X(q[0]), Z(q[1])))); if (shut) c.closePath(); };
    const rio = CIDADE.rios.length > 0, low = (sea: boolean) => { const t = document.createElement('canvas'); t.width = t.height = N; const d = t.getContext('2d')!, im = d.createImageData(N, N), o = im.data; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = X0 + (i + 0.5) * CELL, z = Z0 + (j + 0.5) * CELL, y = g.ter.y(x, z), a = (j * N + i) * 4; let r: number, e: number, b: number; if (sea) { const m = sat(-y / 14), q = Math.abs(((-y / 3) % 1) - 0.5) > 0.44 && y < -1.5 ? 0.06 : 0; r = 36 - 20 * m + q * 90; e = 112 - 50 * m + q * 90; b = 126 - 48 * m + q * 90; } else { const s = clamp((g.ter.y(x - 6, z - 6) - g.ter.y(x + 6, z + 6)) * 0.055, -0.38, 0.42), m = sat((y - 6) / 110), beach = y < 3.2 && (CIDADE.id === 'saotelmo' ? x > 700 : g.ter.kindAt(x, z) === 0 && g.ter.shore(x, z) < 70) ? 1 : 0; r = (beach ? 216 : 92 + 62 * m) * (1 + s); e = (beach ? 196 : 122 + 26 * m) * (1 + s); b = (beach ? 144 : 96 + 12 * m) * (1 + s); } o[a] = r; o[a + 1] = e; o[a + 2] = b; o[a + 3] = !sea && rio && y < -0.02 ? 0 : 255; } d.putImageData(im, 0, 0); return t; };
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(low(true), 0, 0, W, W); const C = coastline() as { main: V2[]; isle: V2[] }, land = low(false); if (CIDADE.seca) c.drawImage(land, 0, 0, W, W); else for (const p of [C.main, C.isle]) { if (p.length < 3) continue; c.save(); path(p); c.lineWidth = 5 * k + 2; c.strokeStyle = 'rgba(190,232,228,.28)'; c.stroke(); c.clip(); c.drawImage(land, 0, 0, W, W); c.restore(); }
    for (const b of g.lay.blocks) { path(b.poly); c.fillStyle = b.zone === 'parque' || b.zone === 'praca' ? INK.green : INK.block; c.fill(); } for (const s of g.lay.strips) { path(s.p, false); c.lineWidth = Math.max(1, s.w * k); c.strokeStyle = s.kind === 'escada' ? '#d9ddd2' : s.kind === 'trilha' ? INK.dirt : s.kind === 'trilho' ? '#5d4a44' : '#93a09b'; c.lineCap = 'butt'; if (s.kind === 'trilho') { c.lineWidth = Math.max(1.6, 2 * k); c.stroke(); c.lineWidth = Math.max(4, 5 * k); c.setLineDash([1.4, 5]); } c.stroke(); c.setLineDash([]); }
    for (const p of g.lay.piers) { c.save(); c.translate(X(p.x), Z(p.z)); c.rotate(-p.r); c.fillStyle = INK.pier; c.fillRect((-p.w / 2) * k, 0, p.w * k, p.len * k); c.restore(); }
    c.lineJoin = c.lineCap = 'round'; for (const pass of [0, 1]) for (const e of g.net.edges) { path(e.p, false); const w = Math.max(e.hw * 2 * k, 2.4); c.lineWidth = pass ? w : w + 2.4; c.strokeStyle = pass ? (e.cls === 'rod' ? INK.rod : e.cls === 'terra' ? INK.dirt : INK.road) : INK.edge; c.stroke(); }
    if (g.lay.spots.amanha) {
      const { x, z, acesso, cais } = AMANHA;
      const rect = (a: number, b: number, half: number, color: string) => {
        c.fillStyle = color;
        c.fillRect(X(a), Z(z - half), (b - a) * k, half * 2 * k);
      };
      rect(...acesso, INK.block);
      rect(...cais, INK.block);
      rect(x - 123, x + 183, 30, '#4d949b');
      rect(x - 123, x + 105, 18, INK.block);
      rect(x - 170, x + 170, 15, '#d3ddd9');
      rect(x - 100, x + 105, 11, INK.build);
    }
    for (const i of g.lay.inst) { if (i.n.startsWith('amanha_')) continue; const m = PREFABS[i.n]; if (!m || m.h * i.s < 3.2 || Math.min(m.w, m.d) < 4.5) continue; c.save(); c.translate(X(i.x), Z(i.z)); c.rotate(-i.r); const w = m.w * i.s * k, d = m.d * i.s * k; c.fillStyle = 'rgba(20,44,52,.35)'; c.fillRect(-w / 2 + 1, -d / 2 + 1.2, w, d); c.fillStyle = m.h > 30 ? '#c8d0c8' : INK.build; c.fillRect(-w / 2, -d / 2, w, d); c.restore(); }
  }
  px(x: number) { return (x - X0) * this.k; } pz(z: number) { return (z - Z0) * this.k; }
  /** Names of the districts, drawn over the map at a constant size. */
  static names(c: CanvasRenderingContext2D, to: (x: number, z: number) => [number, number], size: number) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 ${size}px "Barlow Condensed", "Fira Sans Condensed", sans-serif`; c.lineJoin = 'round'; for (const [x, z, n] of nomes()) { const [a, b] = to(x, z), t = tr(n); c.strokeStyle = 'rgba(9,36,45,.85)'; c.lineWidth = size * 0.26; c.strokeText(t, a, b); c.fillStyle = '#f3f8f3'; c.fillText(t, a, b); } }
}
