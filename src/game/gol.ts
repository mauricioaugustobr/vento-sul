// Football on a pitch of the full size: a ball that can be led and struck, two keepers who throw themselves at it, goals that count, and stands that hear them.
import { clamp, hypot, wrapPi } from '../core/math.ts';
import { fmt, money, type Txt } from '../core/i18n.ts';
import { CIDADE } from '../world/map.ts';
import { someone, outfit } from '../actors/looks.ts';
import type { Person } from '../actors/person.ts';
import type { Piece } from '../physics/debris.ts';
import type { Game } from './game.ts';

/** A pitch with two goals: its middle, which way it runs (0: from west to east, half pi: from north to south), half its length, half its width. */
export interface Estadio { x: number; y: number; z: number; r: number; l: number; w: number; nome: Txt; /** what lies on either side, where a goal counts for one of them */ lados?: [Txt, Txt]; /** colour of the smoke in the stands */ fumaca?: [number, number, number][] }
interface Goleiro { p: Person; s: 1 | -1; v: number; /** thrown at the ball: seconds, to which side, how far, how high */ cai: { t: number; lado: number; d: number; alto: number; pega: boolean } | null; folga: number }
/** Half the width of a goal, its height, how far from the line the penalty spot is. */
const TRAVE = 3.66, ALTO = 2.44, MARCA = 11, CONTATO = 0.42;

export class Futebol {
  g: Game; E: Estadio; bola: Piece | null = null; goleiros: Goleiro[] = []; /** goals into either net since one came here */ placar: [number, number] = [0, 0]; private u0 = 0; private fora = 0; /** seconds until the ball is put back, after a goal */ private volta = -1; private lado: 1 | -1 = 1; private chutando = -1; private c: number; private s: number;
  constructor(g: Game, E: Estadio) { this.g = g; this.E = E; this.c = Math.cos(E.r); this.s = Math.sin(E.r); }
  /** Along the pitch and across it, and back again. */
  private loc(x: number, z: number): [number, number] { const a = x - this.E.x, b = z - this.E.z; return [a * this.c + b * this.s, -a * this.s + b * this.c]; }
  mundo(u: number, v: number): [number, number] { return [this.E.x + u * this.c - v * this.s, this.E.z + u * this.s + v * this.c]; }
  /** The ball comes to rest at a place of the pitch. */
  poe(u: number, v: number) {
    const g = this.g, [x, z] = this.mundo(u, v), y = this.E.y + 0.16; if (!this.bola) { this.bola = g.debris.spawn('bola', x, y, z, { x: 0, y: 0, z: 0 }); this.u0 = u; return; }
    const b = this.bola.b; b.b.setTranslation({ x, y, z }, true); b.b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.b.setAngvel({ x: 0, y: 0, z: 0 }, true); b.read(); b.keep(); this.u0 = u; this.fora = 0;
  }
  private sai() { const g = this.g, i = this.bola ? g.debris.pieces.indexOf(this.bola) : -1; if (i >= 0) g.debris.heal(i); this.bola = null; for (const q of this.goleiros) g.dismiss(q.p); this.goleiros.length = 0; this.volta = -1; }
  offer(): { name: Txt; use: () => void; alt: null } | null {
    const g = this.g, P = g.player, b = this.bola?.b.p; if (!b || this.chutando >= 0 || P.auto || P.me.down || !P.control || P.locked || P.walker.mode !== 'chao' || g.dir?.run || g.police?.level || hypot(P.x - b.x, P.z - b.z) > 1.55 || Math.abs(b.y - P.y) > 0.9) return null;
    return { name: ['Chutar a gol', 'Shoot at goal', 'Tirar al arco'], use: () => this.chuta(), alt: null };
  }
  /** The foot meets the ball a moment after the run-up begins; the ball goes where one looks, bends to the side that is held and flies harder with the running key. */
  private chuta() { const P = this.g.player, d = this.g.cam.dir, a = Math.atan2(d.x, d.z); this.chutando = 0; P.me.yaw = a; P.walker.yaw = a; P.me.an.play('bola'); }
  private bate() {
    const g = this.g, P = g.player, B = this.bola?.b, d = g.cam.dir, I = g.input; if (!B || hypot(P.x - B.p.x, P.z - B.p.z) > 2.4) return; const forte = I.held('correr'), v = forte ? 28 : 22, erro = forte ? 0.055 : 0.02, a = Math.atan2(d.x, d.z) + (g.rnd() - 0.5) * 2 * erro, el = clamp(0.17 + d.y * 0.9, 0.05, 0.62) + (g.rnd() - 0.5) * erro, m = I.move(), h = Math.cos(el) * v;
    B.b.setLinvel({ x: Math.sin(a) * h, y: Math.sin(el) * v, z: Math.cos(a) * h }, true); B.b.setAngvel({ x: Math.cos(a) * 9, y: m.x * -26, z: -Math.sin(a) * 9 }, true); g.audio?.at('bola', B.p.x, B.p.y, B.p.z, 1, forte ? 0.85 : 1, 90); if (forte) g.fx.puff(B.p.x, this.E.y + 0.1, B.p.z, 3, 0.2, [0.5, 0.46, 0.34], 0.3, 0.5, 0.7, 0.8);
  }
  update(dt: number) {
    const g = this.g, E = this.E, P = g.player, d = hypot(P.x - E.x, P.z - E.z); if (d > 150 || Math.abs(P.y - E.y) > 60) { if (this.bola || this.goleiros.length) this.sai(); return; }
    if (this.bola && !g.debris.pieces.includes(this.bola)) this.bola = null; if (!this.bola) this.poe(this.lado * (E.l - MARCA), 0);
    if (this.chutando >= 0) { const t = this.chutando; this.chutando += dt; if (t < CONTATO && this.chutando >= CONTATO) this.bate(); if (this.chutando > 1) this.chutando = -1; }
    const B = this.bola!.b, [u, v] = this.loc(B.p.x, B.p.z), h = B.p.y - E.y, s = u > 0 ? 1 : -1; if (this.volta < 0 && Math.abs(u) > E.l + 0.11 && Math.abs(this.u0) <= E.l + 0.11 && Math.abs(v) < TRAVE && h < ALTO) this.gol(s); this.u0 = u;
    // the net takes the speed out of it
    if (Math.abs(u) > E.l && Math.abs(u) < E.l + 2.4 && Math.abs(v) < TRAVE + 0.3 && h < ALTO + 0.2) { const k = Math.max(0, 1 - 5 * dt); B.b.setLinvel({ x: B.v.x * k, y: B.v.y, z: B.v.z * k }, true); }
    if (this.volta >= 0) { if ((this.volta -= dt) < 0) { this.volta = -1; this.poe(this.lado * (E.l - MARCA), 0); } } else { const fora = Math.abs(u) > E.l + 0.4 || Math.abs(v) > E.w + 3; this.fora = fora ? this.fora + dt : 0; if (this.fora > 2.4) { this.lado = s; this.poe(s * (E.l - MARCA), 0); } }
    this.defende(dt, d, u, v, h);
  }
  private gol(s: 1 | -1) {
    const g = this.g, E = this.E, P = g.player, k = s > 0 ? 1 : 0; this.placar[k]++; this.volta = 4.2; this.lado = s; const n = this.placar[0] + this.placar[1], [x, z] = this.mundo(s * (E.l + 12), 0); for (const q of [-1, 1] as const) { const [a, b] = this.mundo(0, q * (E.w + 18)); g.audio?.at('torcida_gol', a, E.y + 8, b, 1, 0.97 + 0.06 * g.rnd(), 320); } g.audio?.at('apito_juiz', P.x, P.y + 1.6, P.z, 0.5, 1, 90);
    if (!E.lados) P.money += 10; g.hud?.toast(['GOOOOOL!', 'GOOOOOAL!', '¡GOOOOOL!'], E.lados ? fmt(['{a} {x} × {y} {b}', '{a} {x} × {y} {b}', '{a} {x} × {y} {b}'], { a: E.lados[0], x: String(this.placar[1]), y: String(this.placar[0]), b: E.lados[1] }) : fmt(['{n} na rede · {v}', '{n} in the net · {v}', '{n} en la red · {v}'], { n: String(n), v: money(10) }), 'lugar');
    const C = E.fumaca ?? [[0.12, 0.55, 0.25], [0.95, 0.76, 0.12]]; for (let i = 0; i < 26; i++) g.combat.after(g.rnd() * 1.6, () => { const a = this.mundo(s * (E.l + 8 + g.rnd() * 10), (g.rnd() - 0.5) * 50); g.fx.puff(a[0], E.y + 3 + g.rnd() * 5, a[1], 1, 2.2, C[i % C.length], 0.5, 1.6, 3.6, 1.4); }); void x; void z;
    for (const p of g.people) if (!p.auto && !p.down && p !== P.me && hypot(p.p.x - E.x, p.p.z - E.z) < 130 && !this.goleiros.some((q) => q.p === p)) g.combat.after(g.rnd() * 0.7, () => { if (!p.gone && !p.down) p.an.play('festeja'); });
  }
  /** The keepers: they walk along their line after the ball and dive when it comes. */
  private defende(dt: number, d: number, u: number, v: number, h: number) {
    const g = this.g, E = this.E, B = this.bola!.b; if (!this.goleiros.length) { if (d > 125 || g.crowd.left < 12 || g.dir?.run?.film) return; for (const s of [1, -1] as const) { const [x, z] = this.mundo(s * (E.l - 0.5), 0), id = someone('praia', g.rnd), o = outfit(id, g.rnd); o[12] = s > 0 ? 0xf2741c : 0x7a3fc0; o[13] = 0x16181c; const p = g.person(id, x, E.y + 0.02, z, 0, o, 'goleiro'); p.andar = E.y + 0.02; this.goleiros.push({ p, s, v: 0, cai: null, folga: 0 }); } }
    this.goleiros = this.goleiros.filter((q) => !q.p.gone); const vu = B.v.x * this.c + B.v.z * this.s, vv = -B.v.x * this.s + B.v.z * this.c;
    for (const q of this.goleiros) {
      const p = q.p; if (p.down) { p.giro = null; q.cai = null; continue; } const F = q.s * (E.l - 0.5), frente = Math.atan2(-q.s * this.c, -q.s * this.s); q.folga -= dt; const falta = (F - u) * q.s, perto = u * q.s > 0 ? clamp(1 - falta / 40, 0.12, 1) : 0.05;
      if (!q.cai && q.folga < 0 && vu * q.s > 6.5 && falta > 0.4) { const t = falta / (vu * q.s); if (t < 0.62) { const va = v + vv * t, ha = Math.max(0.1, h + B.v.y * t - 4.9 * t * t); if (Math.abs(va) < TRAVE + 0.7 && ha < ALTO + 0.4) { const e = va - q.v, longe = Math.abs(e), pega = g.rnd() < clamp(1.12 - longe / 3.1 - (ha > 1.9 ? 0.18 : 0) - Math.max(0, vu * q.s - 22) * 0.02, 0.05, 0.9); q.cai = { t: 0, lado: Math.sign(e) || 1, d: pega ? longe : Math.min(longe * 0.62, 2), alto: ha, pega }; if (longe > 0.7) p.an.play('festeja'); } } }
      const c = q.cai; if (c) {
        c.t += dt; const k = Math.min(1, c.t / 0.42), tomba = c.d > 0.7 ? 1 : 0, sobe = c.t > 1.5 ? Math.min(1, (c.t - 1.5) / 0.6) : 0, a = tomba * 1.36 * k * (1 - sobe), o = c.d * (tomba ? 0.55 : 0.95) * Math.sin(k * 1.571), pulo = tomba ? Math.sin(k * 3.14) * clamp(c.alto - 0.4, 0, 1.2) * 0.5 : k * (1 - k) * 4 * clamp(c.alto - 1.7, 0, 0.7), [x, z] = this.mundo(F, q.v + c.lado * o); p.p.x = x; p.p.z = z; p.p.y = E.y + 0.02 + pulo; p.yaw = frente;
        // turned about the way it faces: to the left of the keeper lies +v or -v
        const cf = Math.cos(frente / 2), sf = Math.sin(frente / 2), r = -a * c.lado * q.s * 0.5, cr = Math.cos(r), sr = Math.sin(r); if (tomba) p.giro = { x: sf * sr, y: sf * cr, z: cf * sr, w: cf * cr };
        if (c.pega && falta < 0.55 && falta > -0.6 && vu * q.s > 2) { c.pega = false; const [ax, az] = [Math.cos(E.r) * -q.s, Math.sin(E.r) * -q.s]; B.b.setLinvel({ x: ax * (4 + 4 * g.rnd()) + (g.rnd() - 0.5) * 7, y: 2.5 + 2 * g.rnd(), z: az * (4 + 4 * g.rnd()) + (g.rnd() - 0.5) * 7 }, true); g.audio?.at('bola', B.p.x, B.p.y, B.p.z, 0.8, 0.8, 80); g.audio?.at('aplauso', E.x, E.y + 6, E.z, 0.5, 1, 160); g.hud?.toast(['Defendeu o goleiro!', 'The keeper saves it!', '¡Atajó el arquero!'], ['Mire no canto e segure para o lado: a bola faz curva.', 'Aim for the corner and hold to one side: the ball bends.', 'Apunta al ángulo y mantén hacia un lado: la pelota hace curva.'], 'lugar'); }
        if (c.t > 2.1) { p.giro = null; q.v += c.lado * o; q.cai = null; q.folga = 0.3; p.p.y = E.y + 0.02; } continue;
      }
      const quer = clamp(v * perto * 0.7, -2.7, 2.7), e = quer - q.v; q.v += clamp(e, -2.4 * dt, 2.4 * dt); const [x, z] = this.mundo(F, q.v); p.p.x = x; p.p.z = z; p.p.y = E.y + 0.02; p.yaw += wrapPi(frente - p.yaw) * Math.min(1, dt * 6); p.an.crouch = perto > 0.5 ? 0.35 : 0; p.an.loop = perto > 0.5 ? '' : 'cintura';
    }
  }
}
export const futebol = (g: Game): Futebol | null => (CIDADE.estadio ? new Futebol(g, CIDADE.estadio) : null);
