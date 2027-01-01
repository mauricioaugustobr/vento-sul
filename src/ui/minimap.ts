// The porthole in the corner: map, route, symbols, guards' eyes, health and armour on the rim and a windsock that shows the real wind.
import { proximas } from '../world/malha.ts';
import { naRodovia } from '../world/leito.ts';
import { REGIOES } from '../world/mundo.ts';
import { approach, clamp, sat, wrapPi } from '../core/math.ts';
import type { Game } from '../game/game.ts';
import type { MarkKind } from '../story/run.ts';
import { CIDADE } from '../world/map.ts';
import { Chart, INK } from './chart.ts';
import type { Gps } from './gps.ts';
import { sprite } from './icons.ts';

export const COL = { story: '#ff6f2c', way: '#ffc83d', good: '#39b28a', bad: '#ff4a52', sky: '#5cc3ea', foam: '#eef5f0', deep: '#0b2731' };
/** Symbol, badge colour and ink of each kind of mark. */
export const LOOK: Record<MarkKind, [icon: string, back: string, ink: string]> = { lugar: ['lugar', COL.story, '#fff'], carro: ['carro', COL.story, '#fff'], pessoa: ['pessoa', COL.story, '#fff'], inimigo: ['inimigo', COL.bad, '#fff'], item: ['item', COL.story, '#fff'], foto: ['camera', COL.story, '#fff'], anel: ['biruta', COL.way, COL.deep], ajuda: ['vida', COL.good, '#fff'], missao: ['biruta', COL.story, '#fff'], loja: ['bar', COL.foam, COL.deep], corrida: ['corrida', COL.way, COL.deep], entrega: ['entrega', COL.way, COL.deep], pipa: ['pipa', COL.story, '#fff'] };

/** Both maps point to the pavement used by the taxi, outside the building. */
export function prefeituraPin(spots: Game['lay']['spots']) {
  const entry = spots.prefeitura, place = CIDADE.lugares.prefeitura;
  return entry && place ? { x: entry.x, z: entry.z, n: 'prefeitura', name: place.n, back: COL.foam, ink: COL.deep } : null;
}

export function museuPin(spots: Game['lay']['spots']) {
  const entry = spots.amanha, place = CIDADE.lugares.amanha;
  return entry && place ? { x: entry.x, z: entry.z, n: 'amanha', name: place.n, back: COL.foam, ink: COL.deep } : null;
}

export class Minimap {
  g: Game; chart: Chart; gps: Gps; cv: HTMLCanvasElement; private c: CanvasRenderingContext2D; private r = 0; private zoom = 1.1; private hp = 1; private ar = 0; private flash = 0; private t = 0; private wind = 0;
  constructor(g: Game, chart: Chart, gps: Gps) { this.g = g; this.chart = chart; this.gps = gps; this.cv = document.createElement('canvas'); this.cv.className = 'mini'; this.c = this.cv.getContext('2d')!; }
  resize() { const w = this.cv.clientWidth || 190, d = Math.min(2, devicePixelRatio || 1); this.cv.width = this.cv.height = Math.round(w * d); }
  draw(dt: number) {
    const g = this.g, c = this.c, S = this.cv.width, R = S / 2, u = S / 200, P = g.player, p = P.pos, a = P.auto, me = P.me, air = a && (a.kind === 'aviao' || a.kind === 'heli') ? 1 : 0, sp = a ? a.v.speedAbs : 0; this.t += dt; if (!S) return;
    const want = (air ? 0.24 : a ? 0.62 - 0.3 * sat(sp / 40) : 1.05) * u; this.zoom += (want - this.zoom) * Math.min(1, dt * 1.8); const north = g.set.minimap === 'norte', yaw = north ? Math.PI : g.cam.yaw, th = north ? 0 : -Math.PI / 2 - Math.atan2(Math.cos(yaw), Math.sin(yaw)), cs = Math.cos(th), sn = Math.sin(th), k = this.zoom, cy = north || air ? 0 : R * 0.24, in_ = R - 13 * u; this.r = th; const at = (x: number, z: number): [number, number] => { const dx = (x - p.x) * k, dz = (z - p.z) * k; return [R + dx * cs - dz * sn, R + cy + dx * sn + dz * cs]; };
    c.clearRect(0, 0, S, S); c.save(); c.beginPath(); c.arc(R, R, in_, 0, 7); c.clip(); c.fillStyle = INK.deep; c.fillRect(0, 0, S, S); c.save(); c.translate(R, R + cy); c.rotate(th); c.scale(k / this.chart.k, k / this.chart.k); c.drawImage(this.chart.cv, -this.chart.px(p.x), -this.chart.pz(p.z)); c.restore(); c.fillStyle = 'rgba(8,34,43,.14)'; c.fillRect(0, 0, S, S);
    const mundo=g.mundo, eu=mundo.posicao(), alcance=S/k;
    c.save();c.translate(R,R+cy);c.rotate(th);c.scale(k,k);
    const linha=(w:number)=>{
      c.lineJoin='round';c.lineCap='round';
      c.lineWidth=w+3/k;c.strokeStyle='#102f3c';c.stroke();
      c.lineWidth=w;c.strokeStyle='#b4c5b9';c.stroke();
    };
    for(const [v,{de,ate}] of proximas(eu,alcance)){
      c.beginPath();
      for(let m=de;m<=ate;m+=40){
        const q=naRodovia(v,m);
        c.lineTo(q.x-eu.x,q.z-eu.z);
      }
      linha(24);
    }
    for(const r of REGIOES){
      if(Math.abs(eu.x-r.centro.x)>12000||Math.abs(eu.z-r.centro.z)>12000)continue;
      let iniciou=false;
      c.beginPath();
      for(const q of r.acesso){
        if(Math.abs(q.x-eu.x)>alcance||Math.abs(q.z-eu.z)>alcance){iniciou=false;continue;}
        if(iniciou)c.lineTo(q.x-eu.x,q.z-eu.z);
        else c.moveTo(q.x-eu.x,q.z-eu.z);
        iniciou=true;
      }
      linha(10);
    }
    c.restore();
    const pol = g.police; if (pol && pol.level > 0 && !pol.seen) { const [x, y] = at(pol.last.x, pol.last.z), q = (70 + pol.level * 26) * k; c.fillStyle = 'rgba(92,195,234,.2)'; c.strokeStyle = 'rgba(92,195,234,.8)'; c.lineWidth = 2 * u; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); c.stroke(); }
    const L = this.gps.pts; if (L.length > 3) { c.lineJoin = c.lineCap = 'round'; for (const [w, col] of [[8, 'rgba(11,39,49,.75)'], [5, this.gps.colour]] as const) { c.strokeStyle = col; c.lineWidth = w * u; c.beginPath(); for (let i = 0; i < L.length; i += 2) { const [x, y] = at(L[i], L[i + 1]); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); } }
    // who is looking where
    for (const f of g.fighters) { if (f.side !== 'inimigo' || f.p.dead || f.p.gone) continue; const q = f.p.p, d = Math.hypot(q.x - p.x, q.z - p.z); if (d > 130) continue; const [x, y] = at(q.x, q.z); if (f.mind === 'posto' || f.mind === 'alerta' || f.mind === 'busca') { const e = Math.atan2(Math.cos(f.p.yaw), Math.sin(f.p.yaw)) + th, l = 24 * k; const G = c.createRadialGradient(x, y, 0, x, y, l), v = f.mind === 'posto' ? '92,195,234' : '255,200,61'; G.addColorStop(0, `rgba(${v},.62)`); G.addColorStop(1, `rgba(${v},0)`); c.fillStyle = G; c.beginPath(); c.moveTo(x, y); c.arc(x, y, l, e - 0.52, e + 0.52); c.fill(); } this.dot(x, y, 3.6 * u, COL.bad); }
    if (pol) for (const n of pol.units) { const b = n.a.v.b.p, [x, y] = at(b.x, b.z); this.dot(x, y, 5 * u, Math.sin(this.t * 9 + n.a.n) > 0 ? COL.bad : COL.sky); }
    c.restore();
    // symbols, kept on the rim when far away
    const D = g.dir, put = (x: number, z: number, n: string, back: string, ink: string, s: number, keep: boolean) => { let [X, Y] = at(x, z); const dx = X - R, dy = Y - R, d = Math.hypot(dx, dy), m = in_ - 7 * u; if (d > m) { if (!keep) return; X = R + (dx / d) * m; Y = R + (dy / d) * m; } const i = sprite(n, back, ink, 64); if (i.complete && i.naturalWidth) c.drawImage(i, X - s / 2, Y - s / 2, s, s); };
    const cityHall = D && !D.run ? prefeituraPin(g.lay.spots) : null;
    const museum = D && !D.run ? museuPin(g.lay.spots) : null;
    if (museum && Math.hypot(museum.x - p.x, museum.z - p.z) < 260) put(museum.x, museum.z, museum.n, museum.back, museum.ink, 17 * u, false);
    if (cityHall && Math.hypot(cityHall.x - p.x, cityHall.z - p.z) < 260) put(cityHall.x, cityHall.z, cityHall.n, cityHall.back, cityHall.ink, 17 * u, false);
    if (D) { if (!D.run) for (const q of D.places) { if (Math.hypot(q.x - p.x, q.z - p.z) >= 260) continue; if (q.imovel) { const own = !!D.save.imoveis[q.imovel.id]; put(q.x, q.z, own ? 'garagem' : 'casa', own ? COL.good : COL.way, own ? '#fff' : COL.deep, 19 * u, false); } else if (!q.when || q.car || q.when()) put(q.x, q.z, q.kind, q.sabor === undefined ? COL.foam : D.sabores.has(q.sabor) ? COL.good : COL.way, COL.deep, 17 * u, false); } if (!D.run) for (const q of g.escadas.pins()) if (Math.hypot(q.x - p.x, q.z - p.z) < 260) put(q.x, q.z, 'escada', q.mine ? COL.way : COL.foam, COL.deep, 17 * u, false); for (const m of D.marks()) { const l = LOOK[m.kind]; if (m.kind === 'inimigo') { const [x, y] = at(m.x, m.z); if (Math.hypot(x - R, y - R) < in_ - 4 * u) this.dot(x, y, 4 * u, COL.bad); else put(m.x, m.z, l[0], l[1], l[2], 13 * u, m.far); continue; } put(m.x, m.z, l[0], l[1], l[2], (m.m?.next ? 13 : 20) * u, m.far); } if (D.way) put(D.way.x, D.way.z, 'lugar', COL.way, COL.deep, 20 * u, true); if (!D.run) for (const [i, o] of D.owned) if (!o.gone && o !== a && !D.save.garage[i]?.vaga) put(o.v.b.p.x, o.v.b.p.z, o.kind === 'moto' ? 'moto' : o.kind === 'barco' ? 'barco' : o.kind === 'aviao' ? 'aereo' : o.kind === 'heli' ? 'heli' : 'carro', COL.good, '#fff', 17 * u, i < 0); if (pol?.heli) put(pol.heli.a.v.b.p.x, pol.heli.a.v.b.p.z, 'heli', COL.bad, '#fff', 18 * u, true); }
    // Téo
    c.save(); c.translate(R, R + cy); c.rotate(Math.PI - (a ? a.v.b.yaw() : me.yaw) + (north ? 0 : yaw - Math.PI)); c.beginPath(); c.moveTo(0, -9.5 * u); c.quadraticCurveTo(4 * u, 1 * u, 7 * u, 7.5 * u); c.quadraticCurveTo(0, 3.6 * u, -7 * u, 7.5 * u); c.quadraticCurveTo(-4 * u, 1 * u, 0, -9.5 * u); c.fillStyle = '#fff'; c.strokeStyle = COL.deep; c.lineWidth = 2.4 * u; c.stroke(); c.fill(); c.restore();
    // rim: health to the left, armour to the right
    this.hp = approach(this.hp, sat(me.hp / me.max), dt * 1.4); this.ar = approach(this.ar, sat(me.armor / 100), dt * 1.4); this.flash = P.hurtT > 0.6 ? 1 : approach(this.flash, 0, dt * 2.5); const rr = R - 6.5 * u, arc = (s: number, e: number, col: string, w: number) => { c.strokeStyle = col; c.lineWidth = w * u; c.beginPath(); c.arc(R, R, rr, s, e, s > e); c.stroke(); }; c.lineCap = 'butt'; arc(0, 6.2832, COL.deep, 12); const H = Math.PI / 2, g0 = 0.1, sp0 = Math.PI - g0 * 2, low = this.hp < 0.28; arc(H + g0, H + g0 + sp0, 'rgba(238,245,240,.16)', 6); arc(-H + g0, -H + g0 + sp0, 'rgba(238,245,240,.16)', 6); arc(H + g0, H + g0 + sp0 * this.hp, this.flash > 0.05 ? '#fff' : low ? (Math.sin(this.t * 8) > 0 ? COL.bad : '#a82a33') : COL.good, 6); if (this.ar > 0.005) arc(H - g0, H - g0 - sp0 * this.ar, COL.sky, 6);
    // north and the windsock
    if (!north) { const n = th - Math.PI / 2, x = R + Math.cos(n) * rr, y = R + Math.sin(n) * rr; this.dot(x, y, 7.5 * u, COL.deep); c.fillStyle = '#fff'; c.font = `700 ${11 * u}px "Barlow Condensed", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', x, y + 0.6 * u); }
    const W = g.phys.wind, wl = Math.hypot(W.x, W.z); this.wind += (wl - this.wind) * Math.min(1, dt * 2); if (this.wind > 0.9 || air) { const dir = Math.atan2(W.z, W.x) + th, w0 = Math.atan2(-Math.sin(dir), -Math.cos(dir)); void w0; const e = -0.62, x = R + Math.cos(e) * (R - 14 * u), y = R + Math.sin(e) * (R - 14 * u), l = 7 * u; c.save(); this.dot(x, y, 12 * u, COL.deep); c.translate(x, y); c.rotate(dir + Math.sin(this.t * 7) * 0.05 * sat(this.wind / 8)); const open = 0.45 + 0.55 * sat(this.wind / 9); for (let i = 0; i < 4; i++) { const x0 = -l + (i * l) / 2, x1 = x0 + l / 2, w = (n: number) => (4.6 - n * 0.75) * u * (0.72 + 0.28 * open); c.fillStyle = i % 2 ? '#fff' : COL.story; c.beginPath(); c.moveTo(x0, -w(i)); c.lineTo(x1, -w(i + 1)); c.lineTo(x1, w(i + 1)); c.lineTo(x0, w(i)); c.fill(); } c.restore(); }
    void clamp; void wrapPi;
  }
  private dot(x: number, y: number, r: number, col: string) { const c = this.c; c.fillStyle = col; c.strokeStyle = COL.deep; c.lineWidth = Math.max(1, r * 0.32); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); }
}
