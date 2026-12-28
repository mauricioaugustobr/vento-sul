// Lettering inside buildings: names, numbers, notices. Redrawn into one small canvas whenever another storey is built.
import { BufferAttribute, BufferGeometry, CanvasTexture, ClampToEdgeWrapping, LinearFilter, LinearMipmapLinearFilter, NoColorSpace } from 'three';
import type { Estilo, Placa } from '../world/obra.ts';

const PX = 230;
/** background, ink, font, weight, height of the letters, glow */
const E: Record<Estilo, [string, string, string, number, number, number]> = {
  ouro: ['', '#d9b25a', 'Righteous', 400, 0.8, 0.12], preto: ['#17191c', '#f4f1ea', 'Barlow Condensed', 700, 0.66, 0.1], papel: ['#f6f2e4', '#b7261c', 'Barlow Condensed', 700, 0.4, 0], aviso: ['#f2c230', '#1d1f22', 'Barlow Condensed', 700, 0.4, 0.05],
  azul: ['#1c4e80', '#ffffff', 'Archivo Black', 400, 0.6, 0.12], numero: ['', '#d8d2c4', 'Alfa Slab One', 400, 0.94, 0], aco: ['', '#c9ced2', 'Archivo Black', 400, 0.72, 0.08], neon: ['#0b0c0e', '#ffb04a', 'Barlow Condensed', 700, 0.94, 1.6], verde: ['#0f7a43', '#ffffff', 'Archivo Black', 400, 0.6, 0.5],
};
export class Placas {
  cv: HTMLCanvasElement; tex: CanvasTexture; private S: number;
  /** The canvas is a square with this many dots to a side. */
  constructor(S = 1024) { this.S = S; const c = (this.cv = document.createElement('canvas')); c.width = c.height = S; const t = (this.tex = new CanvasTexture(c)); t.flipY = false; t.colorSpace = NoColorSpace; t.wrapS = t.wrapT = ClampToEdgeWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.premultiplyAlpha = false; for (const [, , f, w] of Object.values(E)) void document.fonts.load(`${w} 40px "${f}"`).catch(() => null); }
  malha(L: Placa[]): BufferGeometry {
    const S = this.S, g = this.cv.getContext('2d')!; g.clearRect(0, 0, S, S); g.textAlign = 'center'; g.textBaseline = 'middle'; const pos: number[] = [], nor: number[] = [], uv: number[] = [], e: number[] = [], ix: number[] = [], cells = new Map<string, number[]>(); let cx = 0, cy = 0, row = 0;
    for (const p of [...L].sort((a, b) => b.h - a.h)) {
      const st = E[p.e], key = `${p.e}|${p.t}|${p.w}|${p.h}`; let c = cells.get(key);
      if (!c) {
        const k = Math.min(1, 640 / (p.w * PX)) * (p.e === 'numero' || p.e === 'neon' ? 0.6 : 1), w = Math.max(24, Math.round(p.w * PX * k)), h = Math.max(16, Math.round(p.h * PX * k)); if (cx + w > S) { cx = 0; cy += row + 3; row = 0; } if (cy + h > S) continue; c = [cx, cy, w, h]; cells.set(key, c); cx += w + 3; row = Math.max(row, h);
        const [x, y] = c; if (st[0]) { g.fillStyle = st[0]; g.fillRect(x, y, w, h); if (p.e === 'aviso' || p.e === 'verde' || p.e === 'azul') { g.strokeStyle = st[1]; g.lineWidth = Math.max(1, h * 0.03); g.strokeRect(x + h * 0.06, y + h * 0.06, w - h * 0.12, h - h * 0.12); } }
        // long notices go on two or three lines
        const words = p.t.split(' '), n = p.e === 'papel' || p.e === 'aviso' ? Math.min(3, Math.max(1, Math.round(Math.sqrt((p.t.length * 0.55 * h) / w)))) : 1, lines: string[] = []; for (let i = 0, rest = p.t.length; i < n; i++) { let s = ''; const goal = rest / (n - i); while (words.length && (s.length + words[0].length / 2 < goal || !s)) s += (s ? ' ' : '') + words.shift(); if (i === n - 1) s += (words.length ? ' ' : '') + words.splice(0).join(' '); rest -= s.length + 1; if (s) lines.push(s); }
        lines.forEach((s, i) => { let z = (h / lines.length) * (lines.length > 1 ? 0.72 : st[4]); g.font = `${st[3]} ${z}px "${st[2]}", sans-serif`; const m = g.measureText(s).width, room = w * (st[0] ? 0.86 : 0.97); if (m > room) { z *= room / m; g.font = `${st[3]} ${z}px "${st[2]}", sans-serif`; } const X = x + w / 2, Y = y + (h * (i + 0.5)) / lines.length + z * 0.05; if (p.e === 'ouro' || p.e === 'aco') { g.fillStyle = p.e === 'ouro' ? '#5a3a12' : '#3a4046'; g.fillText(s, X + z * 0.025, Y + z * 0.03); } g.fillStyle = st[1]; g.fillText(s, X, Y); });
      }
      const nx = Math.sin(p.r), nz = Math.cos(p.r), rx = nz, rz = -nx, o = pos.length / 3, [x, y, w, h] = c, u0 = (x + 0.5) / S, u1 = (x + w - 0.5) / S, v0 = (y + 0.5) / S, v1 = (y + h - 0.5) / S; for (const [a, b, u, v] of [[-1, -1, u0, v1], [1, -1, u1, v1], [1, 1, u1, v0], [-1, 1, u0, v0]]) { pos.push(p.x + (rx * a * p.w) / 2, p.y + (b * p.h) / 2, p.z + (rz * a * p.w) / 2); nor.push(nx, 0, nz); uv.push(u, v); e.push(st[5]); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    this.tex.needsUpdate = true; const q = new BufferGeometry(); q.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); q.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); q.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); q.setAttribute('aE', new BufferAttribute(new Float32Array(e), 1)); q.setIndex(ix); return q;
  }
}
