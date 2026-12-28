// Advertising in the cities: billboards of paper, screens of light, lit posters under the street clocks. What hangs there is written in public/anuncios/lista.json, so that whoever sells the space can change it without touching the game. Nothing about the player leaves the browser: the game only counts how long each advert was in view.
import { BufferAttribute, BufferGeometry, CanvasTexture, ClampToEdgeWrapping, DynamicDrawUsage, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace } from 'three';
import { APARELHO } from '../core/aparelho.ts';
import type { Txt } from '../core/i18n.ts';
import { clamp, hypot } from '../core/math.ts';
import { visitas } from '../core/visitas.ts';
import { mats } from '../gfx/materials.ts';
import type { Pipeline } from '../gfx/pipeline.ts';
import { PREFABS, type Inst } from '../world/layout.ts';
import { CIDADE } from '../world/map.ts';
import type { Game } from './game.ts';

/** One advert of the list. */
export interface Anuncio {
  id: string; /** who pays for it, as shown to the player */ marca: string; /** lying picture, twice as wide as high */ arte: string; /** standing picture, two wide and three high (the lying one is cut if there is none) */ retrato?: string; /** silent film for the screens of light, twice as wide as high */ video?: string;
  /** page to open when somebody asks for it */ site?: string; /** ids of cities; none = all of them */ cidades?: string[]; /** first and last day, year-month-day */ de?: string; ate?: string; /** how often it comes up compared with others (1) */ peso?: number; /** of the game itself, or one of its jokes: carries no label */ casa?: boolean;
}
export interface Lista { anuncios: Anuncio[] }
/** How many adverts one visit shows. */
export const VAGAS = 6;
const nome = (s: unknown, tipos: RegExp) => typeof s === 'string' && /^[\w.-]+$/.test(s) && !s.startsWith('.') && tipos.test(s), IMAGEM = /\.(webp|png|jpe?g|avif)$/i, FILME = /\.(mp4|webm)$/i;
/** Adverts that run in a city on a day. A broken entry is left out, never the whole list. */
export function valem(L: Lista, cidade: string, dia: string): Anuncio[] {
  return (Array.isArray(L?.anuncios) ? L.anuncios : []).filter((a) => a && typeof a.id === 'string' && typeof a.marca === 'string' && nome(a.arte, IMAGEM) && (a.retrato === undefined || nome(a.retrato, IMAGEM)) && (a.video === undefined || nome(a.video, FILME)) && (!a.cidades?.length || a.cidades.includes(cidade)) && (!a.de || a.de <= dia) && (!a.ate || a.ate >= dia) && (a.peso ?? 1) > 0);
}
/** Which of them this visit gets: whoever pays comes first, the house fills what is left. */
export function escala(L: Anuncio[], rnd: () => number): Anuncio[] { const chave = (a: Anuncio) => (a.casa ? 1e3 : 0) - Math.log(1e-9 + rnd()) / (a.peso ?? 1); return L.map((a) => [chave(a), a] as const).sort((a, b) => a[0] - b[0]).slice(0, VAGAS).map((q) => q[1]); }
/** Only pages with a lock are opened. */
export const paginaDe = (a: Anuncio): string | null => { try { const u = new URL(a.site ?? ''); return u.protocol === 'https:' ? u.href : null; } catch { return null; } };
/** Which advert comes next: by weight, and not the one that is up already as long as there is another. */
export function sorteia(L: Anuncio[], agora: Anuncio | null, x: number): Anuncio | null { const C = L.length > 1 ? L.filter((a) => a !== agora) : L; let s = C.reduce((n, a) => n + (a.peso ?? 1), 0) * x; for (const a of C) if ((s -= a.peso ?? 1) < 0) return a; return C[C.length - 1] ?? null; }

type Tipo = 'papel' | 'tela' | 'cartaz' | 'hora';
/** A face that shows something: where it is, which way it looks, how large it is. */
export interface Face { tipo: Tipo; i: Inst; x: number; y: number; z: number; nx: number; nz: number; w: number; h: number; o: number; ad: Anuncio | null; prox: Anuncio | null; t: number; /** light of it: goes down and up again when the poster changes */ k: number }
const TIPO: Record<string, Tipo> = { anuncio: 'papel', telao: 'tela', mub: 'cartaz', hora: 'hora' }, TROCA = { papel: 90, cartaz: 26, tela: 9, hora: 0 };
/** Every face in the city that is there for this. */
export function facesDe(inst: readonly Inst[]): Face[] {
  const F: Face[] = []; for (const i of inst) for (const s of (PREFABS[i.n].signs ?? []) as { p: number[]; n: number[]; w: number; h: number; k: string }[]) { const tipo = TIPO[s.k]; if (!tipo) continue; const c = Math.cos(i.r), q = Math.sin(i.r), g = i.s; F.push({ tipo, i, x: i.x + (s.p[0] * c + s.p[2] * q) * g, y: i.y + s.p[1] * g, z: i.z + (-s.p[0] * q + s.p[2] * c) * g, nx: s.n[0] * c + s.n[2] * q, nz: -s.n[0] * q + s.n[2] * c, w: s.w * g, h: s.h * g, o: 0, ad: null, prox: null, t: 0, k: 1 }); } return F;
}
const textura = (c: HTMLCanvasElement): CanvasTexture => { const t = new CanvasTexture(c); t.flipY = false; t.colorSpace = NoColorSpace; t.wrapS = t.wrapT = ClampToEdgeWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; return t; };
const folha = (w: number, h: number): HTMLCanvasElement => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/** The picture fills the place; what does not fit is cut off on both sides. */
function cobre(c: CanvasRenderingContext2D, i: HTMLImageElement | HTMLVideoElement, x: number, y: number, w: number, h: number, zoom = 1, dx = 0) { const W = i instanceof HTMLVideoElement ? i.videoWidth : i.width, H = i instanceof HTMLVideoElement ? i.videoHeight : i.height; if (!W || !H) return; const q = Math.max(w / W, h / H) * zoom, sw = w / q, sh = h / q; c.drawImage(i, clamp((W - sw) / 2 + dx * W, 0, W - sw), (H - sh) / 2, sw, sh, x, y, w, h); }
/** What is paid for says so. */
function etiqueta(c: CanvasRenderingContext2D, a: Anuncio, x: number, y: number, w: number, h: number) { if (a.casa) return; const f = Math.max(9, Math.round(Math.min(h, w) * 0.045)); c.font = `700 ${f}px "Barlow Condensed", sans-serif`; c.textAlign = 'left'; c.textBaseline = 'middle'; const t = 'PUBLICIDADE', m = c.measureText(t).width; c.fillStyle = 'rgba(0,0,0,.66)'; c.fillRect(x + w - m - f * 1.1, y, m + f * 1.1, f * 1.45); c.fillStyle = '#fff'; c.fillText(t, x + w - m - f * 0.55, y + f * 0.78); }

/** All screens of a city show the same programme: one small canvas, a dot of it for every light of the screen. */
class Programa {
  cv = folha(APARELHO.movel ? 416 : 640, APARELHO.movel ? 208 : 320); tex = textura(this.cv); ar: Anuncio; private antes: Anuncio | null = null; private t = 0; private conta = 0; private desde = 9; private img: Map<Anuncio, HTMLImageElement>; private lista: Anuncio[]; private rnd: () => number; private filmes = new Map<Anuncio, HTMLVideoElement>(); private base: string;
  constructor(lista: Anuncio[], img: Map<Anuncio, HTMLImageElement>, base: string, rnd: () => number) { this.lista = lista; this.img = img; this.base = base; this.rnd = rnd; this.ar = sorteia(lista, null, rnd())!; }
  private filme(a: Anuncio): HTMLVideoElement | null { if (!a.video) return null; let v = this.filmes.get(a); if (!v) { v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.src = this.base + a.video; this.filmes.set(a, v); } return v; }
  private quadro(c: CanvasRenderingContext2D, a: Anuncio, x: number, w: number, h: number, t: number) { const v = this.filme(a); if (v && v.readyState >= 2) cobre(c, v, x, 0, w, h); else { const i = this.img.get(a); if (i) cobre(c, i, x, 0, w, h, 1.015 + 0.035 * Math.min(1, t / 10), 0); } etiqueta(c, a, x, 0, w, h); }
  /** Goes on all the time; draws only while somebody can see a screen. */
  update(dt: number, visto: boolean) {
    this.t += dt; const v = this.filmes.get(this.ar), dura = v && v.duration > 3 ? Math.min(30, v.duration) : TROCA.tela; if (this.t > dura && this.lista.length > 1) { this.antes = this.ar; this.ar = sorteia(this.lista, this.ar, this.rnd())!; this.t = 0; this.conta++; const n = this.filme(this.ar); if (n) n.currentTime = 0; }
    for (const [a, f] of this.filmes) { const toca = visto && (a === this.ar || (a === this.antes && this.t < 0.8)); if (toca && f.paused) void f.play().catch(() => null); else if (!toca && !f.paused) f.pause(); }
    if (!visto || (this.desde += dt) < 1 / 15) return; this.desde = 0; const c = this.cv.getContext('2d')!, W = this.cv.width, H = this.cv.height, k = clamp(this.t / 0.7, 0, 1), s = k * k * (3 - 2 * k), A = this.antes;
    if (!A || k >= 1) this.quadro(c, this.ar, 0, W, H, this.t);
    else if (this.conta % 3 === 0) { this.quadro(c, A, -W * s, W, H, 9); this.quadro(c, this.ar, W * (1 - s), W, H, 0); }
    else { this.quadro(c, A, 0, W, H, 9); c.save(); c.beginPath(); if (this.conta % 3 === 1) for (let i = 0; i < 10; i++) c.rect((i * W) / 10, 0, (W / 10) * s + 0.5, H); else for (let i = 0; i < 128; i++) if (((i * 53) % 128) / 128 < s) c.rect((i % 16) * (W / 16), (i >> 4) * (H / 8), W / 16 + 0.5, H / 8 + 0.5); c.clip(); this.quadro(c, this.ar, 0, W, H, 0); c.restore(); }
    this.tex.needsUpdate = true;
  }
}

export class Anuncios {
  g: Game; faces: Face[]; lista: Anuncio[] = []; /** seconds each advert was in view, and how often its page was opened, in this visit */ vistos = new Map<string, { s: number; cliques: number }>(); programa: Programa | null = null;
  private lugar = new Map<Anuncio, number>(); private malhas = new Map<Tipo, Mesh>(); private relogio: HTMLCanvasElement | null = null; private rt: CanvasTexture | null = null; private escrito = ''; private espera = 0; private S = APARELHO.movel ? 1024 : 2048; private base: string;
  constructor(g: Game) { this.g = g; this.faces = facesDe(g.lay.inst); this.base = `${import.meta.env?.BASE_URL ?? './'}anuncios/`; if (g.pipe && this.faces.length) void this.carrega(g.pipe); }
  private async carrega(p: Pipeline) {
    let L: Lista; try { const r = await fetch(this.base + 'lista.json', { cache: 'no-cache' }); if (!r.ok) return; L = (await r.json()) as Lista; } catch { return; /* no list, no adverts: the boards stay blank */ }
    const d = new Date(), dia = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, S = this.S, cv = folha(S, S), c = cv.getContext('2d')!, img = new Map<Anuncio, HTMLImageElement>(); c.fillStyle = '#e9e6de'; c.fillRect(0, 0, S, S); await document.fonts?.load('700 20px "Barlow Condensed"').catch(() => null);
    const abre = (n?: string) => new Promise<HTMLImageElement | null>((ok) => { if (!n) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = this.base + n; });
    // one sheet for everything that is printed: six lying pictures, and below them the same six standing
    await Promise.all(escala(valem(L, CIDADE.id, dia), Math.random).map(async (a, k) => { const [A, R] = await Promise.all([abre(a.arte), abre(a.retrato)]); if (!A) return; img.set(a, A); this.lugar.set(a, k); this.lista.push(a); const x = (k % 2) * (S / 2), y = (k >> 1) * (S / 4); cobre(c, A, x, y, S / 2, S / 4); etiqueta(c, a, x, y, S / 2, S / 4); cobre(c, R ?? A, k * (S / 6), S * 0.75, S / 6, S / 4); etiqueta(c, a, k * (S / 6), S * 0.75, S / 6, S / 4); }));
    if (!this.lista.length) return; const t = textura(cv); for (const q of ['papel', 'cartaz'] as const) this.monta(p, q, t); if (this.faces.some((f) => f.tipo === 'tela')) { this.programa = new Programa(this.lista, img, this.base, Math.random); this.programa.update(0.1, true); this.monta(p, 'tela', this.programa.tex); }
    if (this.faces.some((f) => f.tipo === 'hora')) { this.relogio = folha(128, 64); this.rt = textura(this.relogio); this.monta(p, 'hora', this.rt); this.hora(); }
    for (const f of this.faces) { if (f.tipo === 'papel' || f.tipo === 'cartaz') f.ad = sorteia(this.lista, null, Math.random()); f.t = TROCA[f.tipo] * (0.3 + Math.random()); this.pinta(f); }
  }
  private monta(p: Pipeline, tipo: Tipo, t: CanvasTexture) {
    const F = this.faces.filter((f) => f.tipo === tipo), pos: number[] = [], nor: number[] = [], ix: number[] = []; if (!F.length) return; F.forEach((f, k) => { const o = (f.o = k * 4), rx = f.nz, rz = -f.nx; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(f.x + (rx * a * f.w) / 2, f.y + (b * f.h) / 2, f.z + (rz * a * f.w) / 2); nor.push(f.nx, 0, f.nz); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); for (const [n, q] of [['uv', 2], ['aE', 1]] as const) { const a = new BufferAttribute(new Float32Array(F.length * 4 * q), q); a.setUsage(DynamicDrawUsage); g.setAttribute(n, a); } g.setIndex(ix); const m = new Mesh(g, mats.tela({ uAtlas: { value: t } })); m.frustumCulled = false; m.matrixAutoUpdate = false; p.add(m, {}); this.malhas.set(tipo, m);
  }
  /** Writes picture and light of a face into its mesh. In aE: below 2 paper with lamps of its own, from 2 on a screen of dots. */
  private pinta(f: Face) {
    const m = this.malhas.get(f.tipo); if (!m) return; const u = m.geometry.getAttribute('uv') as BufferAttribute, e = m.geometry.getAttribute('aE') as BufferAttribute, q = 0.75 / this.S, k = f.ad ? this.lugar.get(f.ad)! : 0;
    const [a, b, d, h] = f.tipo === 'papel' ? [(k % 2) / 2 + q, (k >> 1) / 4 + q, ((k % 2) + 1) / 2 - q, ((k >> 1) + 1) / 4 - q] : f.tipo === 'cartaz' ? [k / 6 + q, 0.75 + q, (k + 1) / 6 - q, 1 - q] : [0, 0, 1, 1], luz = f.tipo === 'papel' ? 0.32 : f.tipo === 'cartaz' ? 0.9 * f.k : 3;
    ([[a, h], [d, h], [d, b], [a, b]] as const).forEach(([x, y], n) => { u.setXY(f.o + n, x, y); e.setX(f.o + n, luz); }); u.needsUpdate = e.needsUpdate = true;
  }
  /** The street clocks go with the clock of the game, five minutes at a time, and say how warm it is in between. */
  private hora() { const g = this.g, c = this.relogio?.getContext('2d'); if (!c || !this.rt) return; const m = Math.floor((g.env.time * 60) / 5) * 5, calor = Math.round(25 + 7 * Math.sin(((g.env.time - 9) / 24) * Math.PI * 2) - (g.env.rain > 0.3 ? 4 : 0)), t = Math.floor(g.time / 6) % 3 === 2 ? `${calor}°C` : `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; if (t === this.escrito) return; this.escrito = t; c.fillStyle = '#050607'; c.fillRect(0, 0, 128, 64); c.fillStyle = '#ffb03a'; c.font = '700 60px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 64, 35); this.rt.needsUpdate = true; }
  /** What is on a face now. */
  em(f: Face): Anuncio | null { return f.tipo === 'tela' ? this.programa?.ar ?? null : f.ad; }
  /** The face in front of somebody who stands close to it. */
  diante(x: number, y: number, z: number): Face | null { let b: Face | null = null, m = 1e9; for (const f of this.faces) { const a = f.tipo === 'hora' ? null : this.em(f); if (!a || !paginaDe(a)) continue; const dx = x - f.x, dz = z - f.z, fr = dx * f.nx + dz * f.nz, la = Math.abs(dx * f.nz - dz * f.nx); if (fr < 0.2 || fr > (f.tipo === 'cartaz' ? 2.4 : 7) || la > f.w * 0.5 + 0.4 || Math.abs(y - f.i.y) > 2.5) continue; const d = fr + la; if (d < m) { m = d; b = f; } } return b; }
  offer(): { name: Txt; use: () => void; alt?: undefined } | null {
    const g = this.g, P = g.player; if (!this.lista.length || P.auto || P.walker.mode !== 'chao') return null; const f = this.diante(P.x, P.y, P.z), a = f && this.em(f), u = a && paginaDe(a); if (!a || !u) return null; const n = (s: string) => s.replace('{n}', a.marca);
    return { name: [n('Abrir a página: {n}'), n('Open the page: {n}'), n('Abrir la página: {n}')], use: () => { this.conta(a).cliques++; this.avisa('clique_anuncio', a); globalThis.open?.(u, '_blank', 'noopener,noreferrer'); } };
  }
  private conta(a: Anuncio) { let v = this.vistos.get(a.id); if (!v) this.vistos.set(a.id, (v = { s: 0, cliques: 0 })); return v; }
  /** Whoever agreed to be counted is counted: the name of the advert and the city, nothing else. */
  private avisa(nome: string, a: Anuncio) { visitas.anota(nome, { anuncio: a.id, cidade: CIDADE.id }); }
  update(dt: number) {
    if (!this.malhas.size) return; const g = this.g, c = g.cam.pos, sx = Math.sin(g.cam.yaw), sz = Math.cos(g.cam.yaw); let hora = false, tela = false;
    for (const f of this.faces) {
      const dx = f.x - c.x, dz = f.z - c.z, d = hypot(dx, dz), vista = d < 170 && dx * f.nx + dz * f.nz < 0 && dx * sx + dz * sz > d * 0.6; if (f.tipo === 'hora') { hora ||= d < 60; continue; } if (f.tipo === 'tela') tela ||= vista;
      else if (this.lista.length > 1) { // paper is changed while nobody looks; the light behind a poster goes out and on again
        f.t -= dt; if (f.t < 0 && !f.prox && (f.tipo === 'cartaz' || !vista)) { f.prox = sorteia(this.lista, f.ad, Math.random()); f.t = TROCA[f.tipo] * (0.8 + 0.4 * Math.random()); } const v = f.tipo === 'cartaz' ? dt * 1.8 : 9;
        if (f.prox) { f.k -= v; if (f.k <= 0) { f.ad = f.prox; f.prox = null; f.k = f.tipo === 'papel' ? 1 : 0; } this.pinta(f); } else if (f.k < 1) { f.k = Math.min(1, f.k + v); this.pinta(f); }
      }
      const a = vista && d < clamp(f.w * 14, 14, 110) ? this.em(f) : null; if (a) { const v = this.conta(a), antes = v.s; v.s += dt; if (antes < 2 && v.s >= 2) this.avisa('viu_anuncio', a); }
    }
    this.programa?.update(dt, tela); if (hora && (this.espera -= dt) < 0) { this.espera = 0.5; this.hora(); }
  }
}
