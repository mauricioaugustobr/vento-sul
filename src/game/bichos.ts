// Animals of the place that move by themselves: pink dolphins that leap where somebody can see them, birds on their way over the marsh, caimans that drift with only their eyes above the water.
import { Matrix4, Quaternion, Vector3, Euler } from 'three';
import { fmt, money, type Txt } from '../core/i18n.ts';
import { hypot, wrapPi } from '../core/math.ts';
import { CIDADE } from '../world/map.ts';
import { someone, outfit } from '../actors/looks.ts';
import type { Person } from '../actors/person.ts';
import type { Game } from './game.ts';

/** A group of animals: what, where, how far they roam, how many. */
export interface Bando { tipo: 'boto' | 'garca' | 'tuiuiu' | 'arara' | 'jacare' | 'guara' | 'boi' | 'peixe' | 'gralha'; x: number; z: number; r: number; n: number; /** who dances in place of the oxen */ quem?: string[]; /** models of the body and of the two wings, where a city has birds of its own */ ave?: [string, string, string]; /** hours between which these birds are about: the flight home at dusk */ hora?: [number, number]; /** two files that ride round each other at a gallop */ galope?: boolean; /** fish of an aquarium: level of its water and of its floor, half its length along x and along z; each of them swims alone */ tanque?: { y: number; chao: number; rx: number; rz: number } }
interface Boto { b: Bando; h: number; x: number; z: number; yaw: number; v: number; s: number; /** seconds until the next leap; below zero: how long it has been in the air */ t: number; salto: { t: number; d: number; h: number } | null; fase: number; /** for the splashes */ fora: boolean }
/** A flock: its leader follows a wide loop of its own, the others keep their place behind it. */
interface Voo { b: Bando; h: number[][]; a: number; w: number; alt: number; fase: number[]; x: number; y: number; z: number; yaw: number; roll: number }
/** Body, wing span, metres per second, beats per second, share of the time it glides, colours of the wings, height it likes. */
const AVES = { garca: { n: 'garca_v', s: 0.95, asa: 0.78, v: 9, bate: 2.3, plana: 0.12, c1: 0xf6f5ef, c2: 0xeeece4, alt: 15, vao: 2.3 }, tuiuiu: { n: 'tuiuiu_v', s: 1.15, asa: 1.32, v: 8, bate: 1.4, plana: 0.62, c1: 0xf2f0e9, c2: 0xefece4, alt: 34, vao: 6.5 }, arara: { n: 'arara_v', s: 0.72, asa: 0.6, v: 11, bate: 3.4, plana: 0.05, c1: 0x2347b8, c2: 0x16307f, alt: 11, vao: 1.5 }, guara: { n: 'guara_v', s: 0.86, asa: 0.66, v: 9.5, bate: 2.7, plana: 0.18, c1: 0xd9301c, c2: 0xb02014, alt: 13, vao: 1.9, asas: ['asa_ge', 'asa_gd'] }, gralha: { n: 'gralha_v', s: 0.86, asa: 0.42, v: 8.5, bate: 3.9, plana: 0.16, c1: 0x2a62d8, c2: 0x12266a, alt: 13, vao: 1.7, asas: ['asa_ze', 'asa_zd'] } } as const;
/** A title and what stands below it. */
const T2 = (a: Txt, b: Txt): [Txt, Txt] => [a, b];
const M = new Matrix4(), A = new Matrix4(), B = new Matrix4(), P0 = new Vector3(), P = new Vector3(), Q = new Quaternion(), E = new Euler(), S = new Vector3(), VE = 520, VA = 420;

export class Bichos {
  g: Game; botos: Boto[] = []; voos: Voo[] = []; /** oxen of the June feast, and the rotors of the wind turbines */ bois: { x: number; z: number; r: number; h: number; a: number; w: number; f: number; n: string; galope?: boolean }[] = []; helices: { x: number; y: number; z: number; r: number; h: number; a: number; w: number }[] = [];
  constructor(g: Game) {
    this.g = g; for (const i of CIDADE.helices ? g.lay.inst : []) if (i.n === 'eolica_t') this.helices.push({ x: i.x + Math.sin(i.r) * 4.6, y: i.y + 82, z: i.z + Math.cos(i.r) * 4.6, r: i.r, h: -1, a: g.rnd() * 6.283, w: 1.1 + g.rnd() * 0.25 });
    for (const b of CIDADE.bichos ?? []) {
      if (b.tipo === 'boi' && b.galope) { const m = b.n >> 1; for (let i = 0; i < b.n; i++) { const k = i < m ? 0 : 1, j = i % m; this.bois.push({ x: b.x, z: b.z, r: b.r - k * 5, h: -1, a: j * (3.6 / (b.r - k * 5)) + k * 3.1, w: k ? -1 : 1, f: g.rnd() * 6, n: b.quem![k % b.quem!.length], galope: true }); } continue; }
      if (b.tipo === 'boi') { for (let i = 0; i < b.n; i++) this.bois.push({ x: b.x, z: b.z, r: b.r * (0.42 + 0.29 * i), h: -1, a: (i / b.n) * 6.283, w: i % 2 ? -1 : 1, f: g.rnd() * 6, n: (b.quem ?? ['boi_m', 'boi_n', 'boi_o'])[i % (b.quem?.length ?? 3)] }); continue; }
      if (b.tipo === 'peixe' && b.tanque) { const T = b.tanque, h = T.y - T.chao; for (let i = 0; i < b.n; i++) { const c = (i * 0.618) % 1; this.peixes.push({ b, h: -1, a: i * 2.4, w: i % 3 === 1 ? -1 : 1, r: 0.42 + 0.56 * c, y: -0.34 - (h - 1.0) * ((i * 0.382 + 0.15) % 1), f: g.rnd() * 6, s: 0.88 + g.rnd() * 0.24, dx: 0, dz: 0, n: b.quem![i % b.quem!.length] }); } continue; }
      if (b.tipo === 'peixe') { for (let i = 0; i < b.n; i++) { const c = (i / 6) | 0, j = i % 6, w = c % 2 ? -1 : 1; this.peixes.push({ b, h: -1, a: c * 1.7 - w * j * 0.085, w, r: b.r * (0.42 + 0.16 * ((c * 3) % 4)) + (j % 3) * 0.55 - 0.5, y: -0.55 - 0.42 * ((c * 5) % 4) - 0.16 * (j % 4), f: g.rnd() * 6, s: 0.85 + g.rnd() * 0.5, dx: 0, dz: 0, n: (b.quem ?? ['peix_d'])[c % (b.quem?.length ?? 1)] }); } continue; }
      if (b.tipo === 'boto' || b.tipo === 'jacare') for (let i = 0; i < b.n; i++) { let x = b.x, z = b.z; for (let q = 0; q < 30; q++) { const a = g.rnd() * 6.283, d = Math.sqrt(g.rnd()) * b.r; x = b.x + Math.cos(a) * d; z = b.z + Math.sin(a) * d; if (b.tipo === 'boto' || g.ter.shore(x, z) < -5) break; } this.botos.push({ b, h: -1, x, z, yaw: g.rnd() * 6.283, v: b.tipo === 'boto' ? 1.6 + g.rnd() : 0.35 + g.rnd() * 0.4, s: 0.85 + g.rnd() * 0.3, t: 2 + g.rnd() * 9, salto: null, fase: g.rnd() * 6, fora: false }); }
      else this.voos.push({ b, h: [], a: g.rnd() * 6.283, w: g.rnd() < 0.5 ? 1 : -1, alt: AVES[b.tipo].alt * (0.85 + g.rnd() * 0.4), fase: Array.from({ length: b.n }, () => g.rnd() * 6.283), x: b.x, y: 0, z: b.z, yaw: 0, roll: 0 });
    }
  }
  /** Dromedaries on their round: one behind the other, up and down the sand, nodding. */
  private filas: { L: NonNullable<typeof CIDADE.caravanas>[number]; c: number[]; s: number; h: number[]; f: number }[] | null = null;
  private caravana(dt: number) {
    const g = this.g, e = g.cam.pos; this.filas ??= CIDADE.caravanas!.map((L) => { const c = [0]; for (let i = 0; i + 1 < L.p.length; i++) c.push(c[i] + hypot(L.p[i + 1][0] - L.p[i][0], L.p[i + 1][1] - L.p[i][1])); return { L, c, s: g.rnd() * c[c.length - 1], h: [], f: 0 }; });
    for (const q of this.filas) {
      const { L, c } = q, T = c[c.length - 1], em = (s: number): [number, number] => { s = ((s % T) + T) % T; let i = 0; while (i < L.p.length - 2 && c[i + 1] < s) i++; const t = (s - c[i]) / (c[i + 1] - c[i] || 1); return [L.p[i][0] + (L.p[i + 1][0] - L.p[i][0]) * t, L.p[i + 1][1] * t + L.p[i][1] * (1 - t)]; }, [x0, z0] = em(q.s); if (hypot(x0 - e.x, z0 - e.z) > 420) { for (const h of q.h) g.props.free(h); q.h = []; continue; }
      if (!q.h.length) q.h = Array.from({ length: L.n }, (_, i) => g.props.alloc(L.quem[i % L.quem.length], 0xffffff, 0xffffff, 420)); const P = g.player, para = !P.auto && Array.from({ length: L.n }, (_, i) => em(q.s - i * L.passo)).some(([x, z]) => hypot(x - P.x, z - P.z) < 1.9); if (!para) { q.s += L.v * dt; q.f += dt * 3.3; }
      q.h.forEach((h, i) => { if (h < 0) return; const s = q.s - i * L.passo, [x, z] = em(s), [ax, az] = em(s + 0.9), [bx, bz] = em(s - 0.9), y = g.lay.ground(x, z), sobe = Math.atan2(g.lay.ground(ax, az) - g.lay.ground(bx, bz), hypot(ax - bx, az - bz) || 1), f = q.f + i * 1.7; M.compose(P0.set(x, y + 0.03 * Math.abs(Math.sin(f)), z), Q.setFromEuler(E.set(-sobe + 0.022 * Math.sin(f * 2), Math.atan2(ax - bx, az - bz) + 0.02 * Math.sin(f), 0.035 * Math.sin(f), 'YXZ')), S.set(1, 1, 1)); g.props.put(h, M); });
    }
  }
  /** Fish of a clear spring: shoals of six that go round and dart aside when somebody swims into them. */
  peixes: { b: Bando; h: number; a: number; w: number; r: number; y: number; f: number; s: number; dx: number; dz: number; n: string; /** where it is just now */ em?: [number, number, number] }[] = [];
  private cardume(dt: number) {
    const g = this.g, c = g.cam.pos, P = g.player; for (const q of this.peixes) {
      const o = q.b; if (hypot(o.x - c.x, o.z - c.z) > 130) { if (q.h >= 0) { g.props.free(q.h); q.h = -1; } continue; } if (q.h < 0) q.h = g.props.alloc(q.n, 0xffffff, 0xffffff, 130); const susto = Math.min(1, hypot(q.dx, q.dz) / 1.2), v = 0.55 + 0.25 * Math.sin(q.f * 0.4 + q.r) + susto * 1.6, T = o.tanque, em = (a: number): [number, number] => { if (T) { const r = q.r * (0.94 + 0.06 * Math.sin(a * 3 + q.y * 9)); return [o.x + Math.cos(a) * r * T.rx, o.z + Math.sin(a) * r * T.rz]; } const r = q.r * (0.86 + 0.14 * Math.sin(a * 3 + o.x)); return [o.x + Math.cos(a) * r * 1.2, o.z + Math.sin(a) * r * 0.86]; };
      q.f += dt * (2 + v * 5); const [x0, z0] = em(q.a), e = 0.03 * q.w, [x1, z1] = em(q.a + e); q.a += ((v * dt) / (hypot(x1 - x0, z1 - z0) || 1)) * e; let x = x0 + q.dx, z = z0 + q.dz; const ex = x - P.x, ez = z - P.z, d = hypot(ex, ez); if (d < 2.4 && P.y < 0.5 && !T) { const k = ((2.4 - d) * 3.4 * dt) / (d || 1); q.dx += ex * k; q.dz += ez * k; } else { const k = Math.exp(-dt * 0.7); q.dx *= k; q.dz *= k; } x = x0 + q.dx; z = z0 + q.dz;
      const y = T ? Math.max(T.chao + 0.34, T.y + q.y + 0.16 * Math.sin(q.f * 0.11 + q.r * 9)) : Math.max(g.ter.y(x, z) + 0.3, q.y + 0.12 * Math.sin(q.f * 0.21)); if (y > -0.22 && !T) { g.props.hide(q.h); continue; } q.em = [x, y, z]; M.compose(P0.set(x, y, z), Q.setFromEuler(E.set(0, Math.atan2(x1 - x0, z1 - z0) + 0.2 * Math.sin(q.f), 0.05 * Math.sin(q.f * 0.5), 'YXZ')), S.set(q.s, q.s, q.s)); g.props.put(q.h, M);
    }
  }
  /** Ripe mangoes: they fall on heads, on roofs of cars and on the pavement, and whoever walks over one eats it. */
  private pes: { x: number; y: number; z: number; s: number }[] | null = null; private frutas: { h: number; x: number; y: number; z: number; v: number; chao: number; t: number }[] = []; private proxima = 4;
  private mangas(dt: number, [pe, fruta, pinha]: [string, string, 'pinha'?]) {
    const g = this.g, P = g.player; this.pes ??= [...g.lay.plants, ...g.lay.inst].filter((i) => i.n === pe).map((i) => ({ x: i.x, y: i.y, z: i.z, s: i.s }));
    if ((this.proxima -= dt) < 0) { this.proxima = 3 + g.rnd() * 7; const L = this.pes.filter((q) => hypot(q.x - P.x, q.z - P.z) < 16); if (L.length && !g.dir?.quiet) { const q = L[(g.rnd() * L.length) | 0], perto = g.rnd() < 0.3 && hypot(q.x - P.x, q.z - P.z) < 4.4 * q.s, a = g.rnd() * 6.283, d = (1 + g.rnd() * 3) * q.s, x = perto ? P.x : q.x + Math.sin(a) * d, z = perto ? P.z : q.z + Math.cos(a) * d, y = q.y + (pinha ? 13.6 : 4.7) * q.s; this.frutas.push({ h: g.props.alloc(fruta, 0xffffff, 0xffffff, 60), x, y, z, v: 0, chao: g.phys.floor(x, z, y - 0.3), t: 0 }); } }
    this.frutas = this.frutas.filter((f) => {
      if (f.y > f.chao) { const y0 = f.y; f.v += 9.8 * dt; f.y = Math.max(f.chao, f.y - f.v * dt); for (const p of g.people) if (!p.auto && !p.down && y0 > p.p.y + 1.55 && f.y <= p.p.y + 1.7 && hypot(p.p.x - f.x, p.p.z - f.z) < 0.34) { f.chao = Math.min(f.chao, g.lay.ground(f.x, f.z)); f.x += 0.5; f.v = 0.6; g.audio?.at('soco', f.x, f.y, f.z, 0.5, 1.5); if (p === P.me) g.hud?.toast(...(pinha ? T2(['Caiu pinha na cabeça!', 'A pine cone on the head!', '¡Una piña en la cabeza!'], ['Debaixo de araucária não se tira soneca', 'Never take a nap under an araucaria', 'Debajo de una araucaria no se duerme la siesta']) : T2(['Caiu manga na cabeça!', 'A mango on the head!', '¡Mango en la cabeza!'], ['Aqui se olha para cima antes de parar', 'Around here you look up before you stop', 'Aquí se mira arriba antes de parar'])), 'lugar'); else p.an.act = p.an.act || 'dano'; } if (f.y <= f.chao) g.audio?.at(f.chao > g.lay.ground(f.x, f.z) + 0.6 ? 'lata' : 'encosta', f.x, f.y, f.z, 0.5, 1.2); }
      else if (!P.auto && P.walker.mode === 'chao' && hypot(P.x - f.x, P.z - f.z) < 0.6 && Math.abs(P.y - f.y) < 0.8 && f.t > 0.4) { P.me.hp = Math.min(P.me.max, P.me.hp + 8); g.audio?.ui('pipa'); g.props.free(f.h); return false; }
      f.t += dt; if (f.t > 45 || hypot(P.x - f.x, P.z - f.z) > 60) { g.props.free(f.h); return false; } M.compose(P0.set(f.x, f.y, f.z), Q.setFromEuler(E.set(f.y > f.chao ? f.t * 5 : 1.4, f.x * 7, 0, 'YXZ')), S.set(1, 1, 1)); if (f.h >= 0) g.props.put(f.h, M); return true;
    });
  }
  /** Clouds of spray at the foot of the falls, blown downriver. */
  private neblina(dt: number) { const g = this.g, c = g.cam.pos; for (const q of CIDADE.nevoa!) { const d = hypot(q.x - c.x, q.z - c.z); if (d > 420) continue; let k = q.n * dt * (d < 200 ? 1 : 0.5); while (k > 0) { if (g.rnd() < k) { const a = (g.rnd() - 0.5) * 2 * q.r; g.fx.puff(q.x - q.dz * a, q.y + g.rnd() * 3, q.z + q.dx * a, 1, (5.5 + g.rnd() * 5) * (q.s ?? 1), [0.94, 0.97, 0.99], q.s ? 0.16 : 0.3, 3.3 * (q.s ?? 1), q.s ? 3.6 : 5.4, 3 * (q.s ?? 1)); } k -= 1; } } }
  /** Coatis wait by the walk: whoever stops close loses a biscuit, not every time. */
  private ladroes: { h: number; x: number; y: number; z: number; r: number; t: number; alvo: [number, number] | null }[] | null = null; private folga = 12;
  private quatis(dt: number) {
    const g = this.g, P = g.player, Z = CIDADE.quatis!, c = g.cam.pos; if (hypot(Z.x - c.x, Z.z - c.z) > Z.r + 120) { if (this.ladroes) { for (const q of this.ladroes) g.props.free(q.h); this.ladroes = null; } return; }
    this.ladroes ??= Array.from({ length: Z.n }, () => { const a = g.rnd() * 6.283, d = Math.sqrt(g.rnd()) * Z.r, x = Z.x + Math.sin(a) * d, z = Z.z + Math.cos(a) * d; return { h: g.props.alloc(Z.quem ?? 'quati', 0xffffff, 0xffffff, 120), x, y: g.lay.ground(x, z), z, r: g.rnd() * 6.283, t: g.rnd() * 5, alvo: null }; }); this.folga -= dt;
    for (const q of this.ladroes) {
      const d = hypot(P.x - q.x, P.z - q.z), pe = !P.auto && P.walker.mode === 'chao' && Math.abs(P.y - q.y) < 1.5; if ((q.t -= dt) < 0) { q.t = 2 + g.rnd() * 6; if (pe && d < 11 && this.folga < 4) q.alvo = [P.x + (g.rnd() - 0.5) * 1.6, P.z + (g.rnd() - 0.5) * 1.6]; else if (g.rnd() < 0.55) { const a = g.rnd() * 6.283, e = Math.sqrt(g.rnd()) * Z.r; q.alvo = [Z.x + Math.sin(a) * e, Z.z + Math.cos(a) * e]; } else q.alvo = null; }
      let anda = 0; if (q.alvo) { const dx = q.alvo[0] - q.x, dz = q.alvo[1] - q.z, l = hypot(dx, dz); if (l < 0.35) q.alvo = null; else { const v = d < 11 ? 2.3 : 1.1, nx = q.x + (dx / l) * v * dt, nz = q.z + (dz / l) * v * dt, y = g.lay.ground(nx, nz); if (Math.abs(y - q.y) < 0.5 && g.ter.shore(nx, nz) > 1.5) { q.x = nx; q.z = nz; q.y = y; anda = v; } else q.alvo = null; q.r += wrapPi(Math.atan2(dx, dz) - q.r) * Math.min(1, dt * 7); } } else if (pe && d < 9) q.r += wrapPi(Math.atan2(P.x - q.x, P.z - q.z) - q.r) * Math.min(1, dt * 4);
      if (pe && d < 1.35 && this.folga < 0 && !g.dir?.quiet) { this.folga = 45 + g.rnd() * 40; const n = Math.min(3, P.money); P.money -= n; g.audio?.ui('passa'); g.hud?.toast(['O quati levou o seu biscoito!', 'The coati took your biscuit!', '¡El coatí te robó la galleta!'], ['Ele agradece. Mentira, não agradece.', 'It says thank you. No, it doesn’t.', 'Te lo agradece. Mentira, no lo agradece.'], 'lugar'); const a = Math.atan2(q.x - P.x, q.z - P.z); q.alvo = [q.x + Math.sin(a) * 9, q.z + Math.cos(a) * 9]; q.t = 5; }
      const s = g.time * 11 + q.t; M.compose(P0.set(q.x, q.y + (anda ? Math.abs(Math.sin(s)) * 0.03 : 0), q.z), Q.setFromEuler(E.set(anda ? 0.05 * Math.sin(s) : 0, q.r + (anda ? 0.09 * Math.sin(s * 0.5) : 0), 0, 'YXZ')), S.set(1, 1, 1)); if (q.h >= 0) g.props.put(q.h, M);
    }
  }
  // ---- fishing with dolphins
  private redes: { h: number; x: number; y: number; z: number; a: number; t: number }[] = []; /** when a dolphin last gave the sign */ private sinal = -1e9; private jogou = -1e9;
  /** A dolphin leaps in front of the line: that is the sign, and the nets nearest to it open in the air. */
  private avisa(x: number, z: number) { const g = this.g, L = CIDADE.pesca!, S = g.lay.spots.pesca; if (hypot(S.x - x, S.z - z) > 48) return; this.sinal = g.time; if (hypot(g.cam.pos.x - x, g.cam.pos.z - z) > 220) return; for (const q of this.peixeiros) if (!q.gone && !q.down && hypot(q.p.x - x, q.p.z - z) < 32 && g.rnd() < 0.8) g.combat.after(0.3 + g.rnd() * 1.1, () => { if (q.gone || q.down) return; q.an.act = q.an.act || 'lanca'; g.combat.after(0.32, () => this.lanca(q.p.x, q.p.y + 1.4, q.p.z, L.r + (g.rnd() - 0.5) * 0.5)); }); }
  /** The line in the water: one place in the middle stays free for the player. */
  private peixeiros: Person[] = [];
  private fila() {
    const g = this.g, L = CIDADE.pesca!, S = g.lay.spots.pesca, d = hypot(g.player.x - S.x, g.player.z - S.z); if (d > 200) { for (const q of this.peixeiros) g.dismiss(q); this.peixeiros.length = 0; return; }
    if (!this.peixeiros.length && d < 170 && g.crowd.left > 14 && !g.dir?.run?.film) L.p.forEach(([x, z], i) => { if (i === L.p.length >> 1) return; const id = someone('praia', g.rnd), p = g.person(id, x, g.ter.y(x, z) + 0.02, z, L.r + (g.rnd() - 0.5) * 0.4, outfit(id, g.rnd), 'peixeiro'); p.an.loop = g.pick(['cintura', 'bracos', 'cintura', 'ouve'] as const); p.andar = p.p.y; this.peixeiros.push(p); }); this.peixeiros = this.peixeiros.filter((q) => !q.gone);
  }
  private lanca(x: number, y: number, z: number, a: number) { const g = this.g; this.redes.push({ h: g.props.alloc('tarr_b', 0xffffff, 0xffffff, 260), x, y, z, a, t: 0 }); g.audio?.at('arremesso', x, y, z, 0.4, 0.75, 60); }
  private lancadas(dt: number) {
    const g = this.g; this.redes = this.redes.filter((q) => {
      const t0 = q.t; q.t += dt; const k = Math.min(1, q.t / 0.95), d = 0.6 + 6 * k, x = q.x + Math.sin(q.a) * d, z = q.z + Math.cos(q.a) * d, mar = g.sea.height(x, z), s = 0.16 + 0.84 * Math.min(1, k * 1.5) ** 0.7, y = k < 1 ? q.y + (mar + 0.05 - q.y) * k * k + Math.sin(k * 3.14) * 0.75 : mar + 0.02 - (q.t - 0.95) * 0.32;
      if (t0 < 0.95 && q.t >= 0.95) { for (let i = 0; i < 9; i++) { const e = (i / 9) * 6.283; g.fx.splash(x + Math.cos(e) * 2.4, mar + 0.04, z + Math.sin(e) * 2.4, 0.6); } g.audio?.at('mergulho', x, mar, z, 0.35, 1.7, 60); } if (q.t > 4) { g.props.free(q.h); return false; }
      if (q.h >= 0) { M.compose(P0.set(x, y, z), Q.setFromEuler(E.set((1 - k) * 0.5, q.a + q.t * (k < 1 ? 3.2 : 0.1), 0, 'YXZ')), S.set(s, k < 1 ? s : 0.55, s)); g.props.put(q.h, M); } return true;
    });
  }
  offer(): { name: Txt; use: () => void; alt: null } | null {
    const g = this.g, P = g.player, S = CIDADE.pesca && g.lay.spots.pesca; if (!S || g.time - this.jogou < 2.6 || hypot(P.x - S.x, P.z - S.z) > 5 || P.auto || P.me.down || !P.control || P.locked || g.dir?.run || g.police?.level) return null;
    return { name: ['Jogar a tarrafa', 'Cast the net', 'Lanzar la red'], use: () => this.joga(), alt: null };
  }
  private joga() {
    const g = this.g, P = g.player, a = CIDADE.pesca!.r, bom = g.time - this.sinal < 3.2; this.jogou = g.time; P.me.yaw = a; P.walker.yaw = a; P.me.an.act = P.me.an.act || 'lanca'; this.lanca(P.x, P.y + 1.35, P.z, a);
    g.combat.after(1.5, () => { const n = bom ? 6 + ((g.rnd() * 15) | 0) : g.rnd() < 0.22 ? 1 : 0; if (n) { P.money += n * 6; g.audio?.ui('ganhou'); g.hud?.toast(bom ? ['O boto deu o sinal!', 'The dolphin gave the sign!', '¡El delfín dio la señal!'] : ['Só uma, perdida', 'Just one, lost', 'Solo una, perdida'], fmt(['{n} tainhas na rede · {v}', '{n} mullets in the net · {v}', '{n} lisas en la red · {v}'], { n: String(n), v: money(n * 6) }), 'lugar'); } else g.hud?.toast(['Rede vazia', 'Empty net', 'Red vacía'], ['Espere o boto saltar e jogue logo em seguida.', 'Wait for the dolphin to leap, then cast right away.', 'Espera a que el delfín salte y lanza enseguida.'], 'lugar'); });
  }
  update(dt: number) { this.nada(dt); if (CIDADE.pesca) this.fila(); if (this.redes.length) this.lancadas(dt); if (CIDADE.nevoa) this.neblina(dt); if (CIDADE.quatis) this.quatis(dt); if (CIDADE.mangas) this.mangas(dt, CIDADE.mangas); for (const q of this.voos) this.voa(q, dt); if (this.peixes.length) this.cardume(dt); if (CIDADE.caravanas) this.caravana(dt); if (this.bois.length) this.danca(dt); if (this.helices.length) this.gira(dt); }
  /** Under the skirt somebody runs, stops, bows and spins with the drums. */
  private danca(dt: number) {
    const g = this.g, c = g.cam.pos, t = g.time; for (const q of this.bois) {
      if (hypot(q.x - c.x, q.z - c.z) > 190) { if (q.h >= 0) { g.props.free(q.h); q.h = -1; } continue; } if (q.h < 0) q.h = g.props.alloc(q.n, 0xffffff, 0xffffff, 190); q.f += dt; if (q.galope) { /* an oval, with the lift and the fall of the gallop */ q.a += ((dt * 5.6) / q.r) * q.w; const ca = Math.cos(q.a), sa = Math.sin(q.a), x = q.x + ca * q.r * 1.55, z = q.z + sa * q.r * 0.8, frente = Math.atan2(-sa * 1.55 * q.w, ca * 0.8 * q.w), e = Math.sin(q.f * 13.5); M.compose(P.set(x, g.lay.ground(x, z) + 0.05 + 0.10 * Math.max(0, e), z), Q.setFromEuler(E.set(0.075 * Math.cos(q.f * 13.5), frente, -0.06 * q.w, 'YXZ')), S.set(1, 1, 1)); if (q.h >= 0) g.props.put(q.h, M); if (hypot(x - c.x, z - c.z) < 60 && e > 0.985 && g.rnd() < 0.25) g.fx.puff(x, g.lay.ground(x, z) + 0.1, z, 1, 0.35, [0.62, 0.48, 0.36], 0.22, 0.5, 1.1, 0.6); continue; } const s = q.f % 11, corre = s < 6.2 ? 1 : 0, volta = s > 8.2 && s < 10.2 ? (s - 8.2) / 2 : 0; q.a += ((dt * 2.1 * corre) / q.r) * q.w; const x = q.x + Math.cos(q.a) * q.r, z = q.z + Math.sin(q.a) * q.r, frente = Math.atan2(-Math.sin(q.a) * q.w, Math.cos(q.a) * q.w), pulo = Math.abs(Math.sin(t * 6.9 + q.r)), y = g.lay.ground(x, z) + pulo * (corre ? 0.075 : 0.045);
      M.compose(P.set(x, y, z), Q.setFromEuler(E.set((corre ? 0.05 : 0.17 * Math.sin(t * 3.45)) + pulo * 0.03, frente + 0.24 * Math.sin(t * 3.45 + q.r) + volta * volta * (3 - 2 * volta) * 6.283, 0.09 * Math.sin(t * 6.9), 'YXZ')), S.set(1, 1, 1)); if (q.h >= 0) g.props.put(q.h, M);
    }
  }
  private gira(dt: number) {
    const g = this.g, c = g.cam.pos, v = 0.75 + 0.5 * Math.min(1, g.env.wind ?? 0.5); for (const q of this.helices) { if (hypot(q.x - c.x, q.z - c.z) > 2400) { if (q.h >= 0) { g.props.free(q.h); q.h = -1; } continue; } if (q.h < 0) q.h = g.props.alloc('eolica_h', 0xffffff, 0xffffff, 2400); q.a += dt * q.w * v; M.compose(P.set(q.x, q.y, q.z), Q.setFromEuler(E.set(0, q.r, q.a, 'YXZ')), S.set(1, 1, 1)); if (q.h >= 0) g.props.put(q.h, M); }
  }
  private voa(q: Voo, dt: number) {
    const g = this.g, c = g.cam.pos, d = AVES[q.b.tipo as keyof typeof AVES], on = hypot(q.b.x - c.x, q.b.z - c.z) < q.b.r + VA && g.env.night < 0.75 && (!q.b.hora || (g.env.time > q.b.hora[0] && g.env.time < q.b.hora[1])), [corpo, ae, ad] = q.b.ave ?? [d.n, 'asas' in d ? d.asas[0] : 'asa_e', 'asas' in d ? d.asas[1] : 'asa_d']; if (!on) { if (q.h.length) { for (const l of q.h) for (const i of l) g.props.free(i); q.h = []; } return; }
    if (!q.h.length) q.h = q.fase.map(() => [g.props.alloc(corpo, 0xffffff, 0xffffff, VA), g.props.alloc(ae, d.c1, d.c2, VA), g.props.alloc(ad, d.c1, d.c2, VA)]);
    // the loop is not a circle: it swells and shrinks, and so do the turns
    const pos = (a: number): [number, number] => { const r = q.b.r * (0.62 + 0.3 * Math.sin(a * 2 + q.fase[0]) + 0.08 * Math.sin(a * 5)); return [q.b.x + Math.cos(a) * r, q.b.z + Math.sin(a) * r]; }; const [x0, z0] = pos(q.a), e = 0.02 * q.w, [x1, z1] = pos(q.a + e); q.a += ((d.v * dt) / (hypot(x1 - x0, z1 - z0) || 1)) * e; const yaw = Math.atan2(x1 - x0, z1 - z0), dy = wrapPi(yaw - q.yaw); q.roll += (Math.max(-0.7, Math.min(0.7, (-dy / Math.max(dt, 0.004)) * 0.9)) - q.roll) * Math.min(1, dt * 1.4); q.yaw = yaw; q.x = x0; q.z = z0; const chao = Math.max(0, g.ter.y(x0, z0)), alvo = chao + q.alt + 3 * Math.sin(q.a * 3); q.y = q.y ? q.y + (alvo - q.y) * Math.min(1, dt * 0.6) : alvo;
    const cy = Math.cos(q.yaw), sy = Math.sin(q.yaw); q.fase.forEach((f, i) => {
      q.fase[i] = f + dt * d.bate * 6.283 * (0.94 + 0.06 * Math.sin(i * 3)); const k = Math.ceil(i / 2), l = i % 2 ? 1 : -1, ox = l * k * d.vao * (1 + 0.12 * Math.sin(f * 0.11 + i)), oz = -k * d.vao * 0.95 + 0.4 * Math.sin(f * 0.07 + i * 2), oy = 0.35 * Math.sin(f * 0.09 + i), plana = 0.5 + 0.5 * Math.sin(f * 0.045 + i * 1.7) < d.plana, bat = plana ? 0.1 + 0.03 * Math.sin(f * 0.3) : 0.12 + 0.62 * Math.sin(f), px = q.x + ox * cy + oz * sy, pz = q.z - ox * sy + oz * cy, py = q.y + oy - (plana ? 0 : Math.cos(f) * 0.05), H = q.h[i];
      M.compose(P.set(px, py, pz), Q.setFromEuler(E.set(0, q.yaw, q.roll, 'YXZ')), S.set(d.s, d.s, d.s)); if (H[0] >= 0) g.props.put(H[0], M); for (const w of [1, -1]) { const j = w > 0 ? 1 : 2; if (H[j] < 0) continue; const z = d.asa / d.s; A.compose(P.set(w * 0.055, 0.035, 0.05), Q.setFromEuler(E.set(plana ? 0.03 : -0.12 * Math.cos(f), 0, w * bat, 'YXZ')), S.set(z, z, z)); g.props.put(H[j], B.multiplyMatrices(M, A)); }
    });
  }
  private nada(dt: number) {
    const g = this.g, c = g.cam.pos; for (const q of this.botos) {
      const longe = hypot(q.b.x - c.x, q.b.z - c.z) > q.b.r + VE; if (longe) { if (q.h >= 0) { g.props.free(q.h); q.h = -1; } continue; } const jac = q.b.tipo === 'jacare'; if (q.h < 0) q.h = g.props.alloc(jac ? 'jacare' : q.b.quem?.[0] ?? 'boto_v', 0xffffff, 0xffffff, VE);
      if (jac) { // it steers for deeper water long before the bank and stops now and then to think
        q.fase += dt * 0.4; const v = q.v * Math.max(0, Math.sin(q.fase * 0.5) + 0.35), dx = q.b.x - q.x, dz = q.b.z - q.z, fx = q.x + Math.sin(q.yaw) * 5, fz = q.z + Math.cos(q.yaw) * 5; let quer = Math.sin(q.fase * 0.9) * 0.25; if (g.ter.shore(fx, fz) > -3.5 || hypot(dx, dz) > q.b.r) quer = Math.max(-0.7, Math.min(0.7, wrapPi(Math.atan2(dx, dz) - q.yaw) * 1.4)); q.yaw = wrapPi(q.yaw + quer * dt); q.x += Math.sin(q.yaw) * v * dt; q.z += Math.cos(q.yaw) * v * dt; if (q.h >= 0) { M.compose(P.set(q.x, g.sea.height(q.x, q.z) - 0.165 * q.s, q.z), Q.setFromEuler(E.set(0.015, q.yaw + Math.sin(q.fase * 3) * 0.05 * (v > 0.1 ? 1 : 0), 0, 'YXZ')), S.set(q.s, q.s, q.s)); g.props.put(q.h, M); } continue;
      }
      // round and round within the group's water, a little closer together, never on to the bank
      const dx = q.b.x - q.x, dz = q.b.z - q.z, d = hypot(dx, dz); q.fase += dt * (0.5 + q.v * 0.2); let quer = Math.sin(q.fase * 0.7) * 0.5; if (d > q.b.r * 0.8) quer += wrapPi(Math.atan2(dx, dz) - q.yaw) * 0.9; if (!g.sea.isWater(q.x + Math.sin(q.yaw) * 9, q.z + Math.cos(q.yaw) * 9)) quer = 1.6; const J = q.salto, v = J ? 5.4 : q.v; if (!J) q.yaw = wrapPi(q.yaw + Math.max(-1.2, Math.min(1.2, quer)) * dt); q.x += Math.sin(q.yaw) * v * dt; q.z += Math.cos(q.yaw) * v * dt; const mar = g.sea.height(q.x, q.z);
      let y: number, pitch: number, roll = 0; if (J) { J.t += dt; const k = J.t / J.d; y = mar - 0.75 + (J.h + 0.75) * 4 * k * (1 - k); pitch = Math.atan2((J.h + 0.75) * 4 * (1 - 2 * k), J.d * 5.4) * 1.05; roll = Math.sin(k * 3.14) * 0.35 * (q.s > 1 ? 1 : -1); if (k >= 1) { q.salto = null; q.t = (CIDADE.pesca && q.b.quem ? 14 : 5) + g.rnd() * 14; } }
      else { /* between leaps it comes up to breathe: a back, a breath, gone */ const u = Math.sin(q.fase * 1.35); y = mar - 0.62 + Math.max(0, u) * 0.52; pitch = Math.cos(q.fase * 1.35) * 0.16; if ((q.t -= dt) < 0) { q.salto = { t: 0, d: 1.25 + q.s * 0.35, h: 0.9 + g.rnd() * 1.1 }; if (CIDADE.pesca && q.b.quem) this.avisa(q.x, q.z); } }
      const fora = y > mar + 0.15; if (fora !== q.fora) { q.fora = fora; if (J && hypot(q.x - c.x, q.z - c.z) < 160) { g.fx.splash(q.x, mar + 0.05, q.z, fora ? 1.5 : 2.6, Math.sin(q.yaw) * 1.5, Math.cos(q.yaw) * 1.5); g.audio?.at('mergulho', q.x, mar, q.z, fora ? 0.25 : 0.5, 1.15, 70); } }
      if (q.h >= 0) { if (y < mar - 0.55) g.props.hide(q.h); else { M.compose(P.set(q.x, y, q.z), Q.setFromEuler(E.set(-pitch, q.yaw, roll, 'YXZ')), S.set(q.s, q.s, q.s)); g.props.put(q.h, M); } }
    }
  }
}
