// The people of São Telmo: strolling, chatting, sunbathing, filming, running away or fighting back.
import { Buckets, clamp, sat, wrapPi } from '../core/math.ts';
import { tr } from '../core/i18n.ts';
import type { Game } from '../game/game.ts';
import type { Loose } from '../physics/world.ts';
import type { WalkEdge } from '../world/roads.ts';
import { district } from '../world/map.ts';
import type { Auto } from './auto.ts';
import { ladoDe } from './embarque.ts';
import { aPe } from './contato.ts';
import { RUA, lineOf } from './falas.ts';
import { Legs, between } from './legs.ts';
import { outfit, someone, zoneOf } from './looks.ts';
import { COPOS, type Bebida } from './copo.ts';
import type { Assento, Loop } from './motion.ts';
import type { Person } from './person.ts';

type State = 'anda' | 'parado' | 'agrada' | 'foge' | 'medo' | 'olha' | 'briga' | 'espera' | 'desvia' | 'liga' | 'volta';
type Pt = { e: number; k: number; x: number; z: number };
type Stand = { x: number; y: number; z: number; r: number; loop: Loop; zone: string; /** both ends of a conversation carry the same number: nobody talks to thin air */ duo?: number; id?: string; hold?: 'celular' | 'sombrinha' | ''; day?: boolean; /** what the seat is like, when it is no bench of the street */ assento?: Assento; /** street furniture that a vehicle can knock down */ apoio?: Loose; /** something cold in the hand */ bebida?: Bebida; /** part of a dance in the open: these places fill first */ festa?: boolean; /** worn on the head */ chapeu?: string; /** worn over the body */ veste?: string; /** spins while it dances */ gira?: number };
/** The folding chairs of the bars. */
const CADEIRA: Assento = { y: 0.455, z: -0.05, tras: 0.1 };
class Ped {
  p: Person; legs: Legs; st: State = 'anda'; e: WalkEdge | null = null; dir = 1; k = 0; seg = 0; /** closest to the next point so far, and seconds without getting closer */ lo = 1e9; sem = 0; lat = 0; pace = 1.35; t = 0; brave: number; tx = 0; tz = 0; loop: Loop = ''; home: Stand | null = null; cool = 0; from: Person | null = null; hitT = 0; sayT = 0; fleeT = 0; owner: Auto | null = null; aimed = 0; stay = false; /** somebody worth staring at, whether it gets filmed, and who has already been stared at */ eye: Person | null = null; film = true; saw = 0; /** whom they are talking to */ par: Ped | null = null;
  constructor(g: Game, p: Person) { this.p = p; this.legs = new Legs(g, p); this.brave = g.rnd(); }
}
export class Peds {
  g: Game; map = new Map<Person, Ped>(); /** points along the pavements */ pts = new Buckets<Pt>(48); private stands = new Buckets<Stand>(48); density = 1; paused = false; private t = 0; private sayAt = -9; private usedStand = new Map<Stand, Person>(); private duos = 0; /** there is dancing close by */ private festa = false;
  constructor(g: Game) {
    this.g = g; const n = g.net; n.walks.forEach((w, e) => { if (w.cross >= 0) return; for (let i = 0; i + 1 < w.p.length; i++) { const [ax, az] = w.p[i], [bx, bz] = w.p[i + 1], l = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(l / 9)); for (let j = 0; j < m; j++) { const k = (j + 0.5) / m; this.pts.add(ax + (bx - ax) * k, az + (bz - az) * k, { e, k: i + k, x: ax + (bx - ax) * k, z: az + (bz - az) * k }); } } });
    const add = (x: number, z: number, r: number, loop: Loop, zone: string, o: Partial<Stand> = {}) => this.stands.add(x, z, { x, y: o.y ?? g.lay.ground(x, z), z, r, loop, zone, ...o }); let s = 0; const rnd = () => (s = (s * 16807 + 12345) % 2147483647) / 2147483647; s = 9271; /* two out of three have something to drink */ const copo = (v: number): Bebida | undefined => [undefined, 'guaravila', 'jesuino'][Math.abs(Math.round(v * 7)) % 3] as Bebida | undefined;
    for (const [index, i] of g.lay.inst.entries()) {
      if (i === g.lay.bancoBinho) continue;
      const c = Math.cos(i.r), q = Math.sin(i.r), at = (a: number, b: number): [number, number] => [i.x + a * c + b * q, i.z - a * q + b * c]; const zone = zoneOf(district(i.x, i.z));
      if (i.n === 'banco' && rnd() < 0.5) { const [x, z] = at(rnd() < 0.5 ? 0.42 : -0.42, 0.06); add(x, z, i.r, 'sentado', zone, { y: i.y, apoio: g.phys.loose[index] ?? undefined }); }
      if (i.n === 'guardasol' && rnd() < 0.55) { const [x, z] = at(1.1 + rnd() * 0.6, 0.6 - rnd()); add(x, z, i.r + rnd() * 0.8, rnd() < 0.55 ? 'deitado' : 'bracos', 'praia', { y: i.y, day: true }); if (rnd() < 0.5) { const [u, w] = at(-1.4, 0.4 + rnd()); add(u, w, i.r + 1.6 + rnd(), rnd() < 0.5 ? 'cintura' : 'deitado', 'praia', { y: i.y, day: true }); } }
      if (i.n === 'mesa') {
        // Each folding chair has its own angle and distance from the tabletop (props.py, mesa).
        const k = (rnd() * 4) | 0, n = rnd() < 0.36 ? 0 : rnd() < 0.6 ? 2 : 1;
        for (let j = 0; j < n; j++) {
          const seat = (k + j * 2) % 4, f = (seat * 90 + [6, -8, 3, 11][seat]) * Math.PI / 180;
          const radius = [0.70, 0.80, 0.72, 0.86][seat], [x, z] = at(Math.sin(f) * radius, Math.cos(f) * radius);
          add(x, z, i.r + f + Math.PI, 'sentado', zone, { y: i.y, apoio: g.phys.loose[index] ?? undefined, assento: CADEIRA, bebida: copo(x + z) });
        }
      }
      if (i.n === 'volei') for (const [a, b] of [[-2, 3], [2, 4], [-1.6, -3.4], [2.2, -3.8]]) { const [x, z] = at(a, b); add(x, z, i.r + (b > 0 ? Math.PI : 0), 'bracos', 'praia', { y: i.y, day: true }); }
      if (i.n === 'kiosk' || i.n === 'banca') { const f = i.n === 'kiosk' ? 3.6 : 1.7; for (const a of i.n === 'kiosk' ? [-1.8, 0.2, 2.3] : [0.3]) { const [x, z] = at(a, f + rnd() * 0.5); if (a > 0.3) { /* two friends in front of the counter */ const [u, w] = at(a - 1.12, f + 0.35), [X, Z] = at(a, f + 0.35), duo = 1e5 + this.duos++; add(u, w, i.r + Math.PI / 2, 'conversa', zone, { duo }); add(X, Z, i.r - Math.PI / 2, 'conversa', zone, { duo }); continue; } if (a > 0 && i.n === 'kiosk') continue; const b = i.n === 'kiosk' ? copo(x - z) : undefined; add(x, z, i.r + Math.PI + (rnd() - 0.5), rnd() < 0.5 && !b ? 'bracos' : 'cintura', zone, { bebida: b }); } }
      if (i.n === 'ponto') for (const a of [-1.3, 0.6]) if (rnd() < 0.7) { const [x, z] = at(a, 0.75); add(x, z, i.r + (rnd() - 0.5) * 0.7, rnd() < 0.5 ? 'bracos' : 'cintura', zone, { hold: rnd() < 0.5 ? 'celular' : '' }); }
      if ((i.n === 'loj_a' || i.n === 'loj_c' || i.n === 'loj_b') && rnd() < 0.3) { const [x, z] = at((rnd() - 0.5) * 4, PF[i.n] / 2 + 0.6); add(x, z, i.r + (rnd() - 0.5), rnd() < 0.5 ? 'encostado' : 'bracos', zone, { hold: rnd() < 0.3 ? 'celular' : '' }); }
      if (i.n === 'bagagem') for (const [a, b, l] of [[1.7, 2.2, 'trabalha'], [-1.8, -1.6, 'cintura']] as const) { const [x, z] = at(a, b); add(x, z, i.r + (a > 0 ? -1.6 : 1.6), l, 'porto', { y: i.y, id: 'p_worker' }); }
      if (i.n === 'tanque_av' || i.n === 'rebocador') { const [x, z] = at(1.9, i.n === 'tanque_av' ? 1.2 : -0.5); add(x, z, i.r - 1.5, i.n === 'tanque_av' ? 'trabalha' : 'bracos', 'porto', { y: i.y, id: 'p_worker' }); }
      if (i.n === 'saguao') for (const [a, b, l, h] of [[-11, 12.6, 'conversa', 0], [-9.9, 12.6, 'conversa', Math.PI], [-3, 11.9, 'cintura', 0.3], [6.6, 12.3, 'bracos', -0.4], [12.4, 13.4, 'conversa', 1.2], [13.4, 13.8, 'conversa', 1.2 + Math.PI]] as const) { const papo = l === 'conversa', [x, z] = at(a, b); if (rnd() < 0.72 || papo) add(x, z, i.r + h + (papo ? Math.PI / 2 : 0), l, 'centro', { y: i.y, hold: papo || rnd() < 0.4 ? '' : 'celular', duo: papo ? 2e5 + (a < 0 ? 0 : 1) : undefined }); }
      if (i.n === 'totem' && i.x > -30) { /* passengers in line for the ship, and the sailor who checks the tickets */ const G = i.x - 7.6, Z = i.z; for (const [a, b, r, l] of [[-0.9, 11.2, 0, 'cintura'], [0.1, 9.6, 0, 'bracos'], [0.5, 8.7, 0.3, 'conversa'], [-0.2, 7.9, 3.4, 'ouve'], [0.2, 6.6, 0, 'bracos'], [-0.6, 5.2, 0.5, 'cintura'], [0.3, 1, 0.2, 'bracos']] as const) add(G + a, Z + b, r, l, b > 11 ? 'porto' : 'orla', { y: i.y, hold: l === 'bracos' && rnd() < 0.5 ? 'celular' : '' }); }
      if (i.n === 'guindaste' || i.n === 'caixa_g' || i.n === 'gerador') { const [x, z] = at(3, 3); add(x, z, i.r, 'trabalha', 'porto', { id: 'p_worker' }); }
    }
    for (const f of g.lay.figuras) add(f.x, f.z, f.r, f.loop as Loop, zoneOf(district(f.x, f.z)), { y: f.y, duo: f.duo, hold: f.hold, chapeu: f.chapeu, veste: f.veste, gira: f.gira, festa: true });
    // couples and groups chatting on the pavements
    n.walks.forEach((w, k) => { if (w.cross >= 0 || w.len < 20 || k % 3) return; const m = w.p[w.p.length >> 1], [x, z] = m, a = rnd() * 6.28, zone = zoneOf(district(x, z)); add(x + Math.sin(a) * 0.55, z + Math.cos(a) * 0.55, a + Math.PI, 'conversa', zone, { duo: k }); add(x - Math.sin(a) * 0.55, z - Math.cos(a) * 0.55, a, 'conversa', zone, { duo: k }); });
  }
  private want() { const g = this.g, h = g.env.time, w = g.env.weather, z = zoneOf(district(g.player.x, g.player.z)); let k = h < 5 ? 0.18 : h < 7 ? 0.5 : h < 21 ? 1 : h < 23.5 ? 0.62 : 0.3; if (z === 'velha' && h > 18) k = Math.max(k, 0.8); if (w === 'chuva') k *= 0.5; if (w === 'temporal') k *= 0.14; return Math.round(g.preset.crowd * k * this.density); }
  add(p: Person): Ped { let d = this.map.get(p); if (!d) this.map.set(p, (d = new Ped(this.g, p))); return d; }
  /** Civilians only; mission characters keep their own brains. */
  update(dt: number) {
    const g = this.g; this.t -= dt; if (this.t <= 0) { this.t = 0.2; this.populate(); } for (const [p, d] of this.map) { if (p.gone || p.tag !== 'civil') { this.map.delete(p); this.vacate(d); continue; } if ((p.down || p.auto) && d.home?.loop === 'sentado') this.vacate(d); if (p.auto) continue; this.think(p, d, dt); } if (!this.paused) this.greet(); void g;
  }
  private populate() {
    const g = this.g, P = g.player.pos, v = g.player.auto?.v.b.v ?? g.player.walker.v, sp = Math.hypot(v.x, v.z); let n = 0; for (const [p, d] of this.map) { const l = between(p.p, P), away = l > 62 && !g.onScreen(p.p.x, p.p.y + 1, p.p.z, 1); if (l > 125 || (away && (l > 95 || p.dead || (sp > 12 && (p.p.x - P.x) * v.x + (p.p.z - P.z) * v.z < 0))) || (p.dead && l > 25 && p.downT > 60 && away)) { if (d.owner && !d.owner.gone && d.owner.role === 'parado') g.traffic?.loose.add(d.owner); this.vacate(d); g.dismiss(p); this.map.delete(p); } else if (!d.stay) n++; }
    if (this.paused || P.y - Math.max(0, g.ter.y(P.x, P.z)) > 60 || sp > 34) return; this.festa = g.lay.figuras.some((f) => Math.abs(f.x - P.x) < 98 && Math.abs(f.z - P.z) < 98); const w = this.want() + (this.festa ? Math.min(14, Math.round(g.preset.crowd * 0.4)) : 0); for (let k = 0; k < 2 && n < w && g.crowd.left > 10; k++) if (this.spawn(P, v, sp)) n++;
  }
  private spawn(P: { x: number; z: number }, v: { x: number; z: number }, sp: number): boolean {
    const g = this.g, first = g.time < 3, ok = (x: number, z: number) => { const d = Math.hypot(x - P.x, z - P.z); if (d > 108 || d < (first ? 9 : 26)) return false; if (sp > 9 && (x - P.x) * v.x + (z - P.z) * v.z < 0) return false; return first || d > 82 || g.unseen(x, g.lay.ground(x, z) + 0.6, z, 1.5); };
    /* of two places the nearer one: there are many more far away than close by, and those are the ones one sees */ const perto = <T extends { x: number; z: number }>(L: T[]): T => { const a = L[(g.rnd() * L.length) | 0], b = L[(g.rnd() * L.length) | 0]; return Math.hypot(a.x - P.x, a.z - P.z) < Math.hypot(b.x - P.x, b.z - P.z) ? a : b; };
    if (g.rnd() < (this.festa ? 0.82 : 0.46)) { let L: Stand[] = []; const day = g.env.time > 6.5 && g.env.time < 18.3 && g.env.rain < 0.2; this.stands.near(P.x, P.z, 105, (s) => { if (!s.apoio?.down && !this.usedStand.has(s) && (!s.day || day) && (ok(s.x, s.z) || (s.festa && sp < 9 && Math.hypot(s.x - P.x, s.z - P.z) > 58))) L.push(s); }); if (this.festa && g.rnd() < 0.85) { const F = L.filter((s) => s.festa); if (F.length) L = F; } if (L.length) { const D = L.filter((s) => s.duo !== undefined), Q = D.length > 1 && g.rnd() < 0.42 ? D : L, s = perto(Q), two = s.duo === undefined ? null : L.find((q) => q !== s && q.duo === s.duo); if (two === undefined) return false; let t = 0, par: Ped | null = null; for (const q of two ? [s, two] : [s]) { if (g.phys.floor(q.x, q.z, q.y + 2.2) > q.y + (q.loop === 'sentado' ? 1 : 0.45)) { this.usedStand.set(s, g.player.me); if (two) this.usedStand.set(two, g.player.me); return false; } } for (const q of two ? [s, two] : [s]) { const id = q.id ?? someone(q.zone, g.rnd), p = g.person(id, q.x, q.y, q.z, q.r, outfit(id, g.rnd)), d = this.add(p); d.st = 'parado'; d.home = q; d.loop = q.loop; if (q.loop === 'sentado') p.andar = q.y; t ||= q.festa ? 110 + g.rnd() * 160 : 25 + g.rnd() * 60; d.t = q.loop === 'sentado' || q.loop === 'deitado' ? 200 : t; if (q.hold && q.loop !== 'sentado') p.an.hold = q.hold; if (q.chapeu) p.chapeu = q.chapeu; if (q.veste) p.veste = q.veste; if (q.bebida && id !== 'p_moto') { p.an.hold = 'copo'; p.an.copo = COPOS[q.bebida]; p.an.mesa = q.assento ? 0.73 : 0; p.an.goleT = -g.rnd() * 9; } p.an.loop = q.loop; p.an.assento = q.assento ?? null; p.an.ease(0); this.usedStand.set(q, p); if (par) { d.par = par; par.par = d; } par = d; } return true; } }
    const L: Pt[] = []; this.pts.near(P.x, P.z, 108, (q) => { if (ok(q.x, q.z)) L.push(q); }); if (!L.length) return false; const q = perto(L); for (const p of g.people) if (Math.abs(p.p.x - q.x) < 1.4 && Math.abs(p.p.z - q.z) < 1.4) return false; const gy = g.lay.ground(q.x, q.z); if (Math.abs(g.phys.floor(q.x, q.z, gy + 2.2) - gy) > 0.7) return false; const [x, z] = this.noCaminho(q), zone = zoneOf(district(x, z)), id = someone(zone, g.rnd), p = g.person(id, x, g.lay.ground(x, z), z, 0, outfit(id, g.rnd)), d = this.add(p); this.onto(d, { ...q, x, z }); return true;
  }
  /** Where a path passes closest to a point, and between which two of its corners. */
  private noCaminho(q: Pt): [number, number, number] { const P = this.g.lay.calcadas.caminho(q.e).p; let bd = 1e9, bx = q.x, bz = q.z, bi = 0; for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, t = clamp(((q.x - ax) * dx + (q.z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), x = ax + dx * t, z = az + dz * t, l = (x - q.x) ** 2 + (z - q.z) ** 2; if (l < bd) { bd = l; bx = x; bz = z; bi = i; } } return [bx, bz, bi]; }
  private onto(d: Ped, q: Pt) { const g = this.g; d.st = 'anda'; d.e = g.lay.calcadas.caminho(q.e); d.dir = g.rnd() < 0.5 ? 1 : -1; d.k = this.noCaminho(q)[2]; d.lat = (g.rnd() - 0.5) * 1.3; d.pace = d.p.id === 'p_run' && g.rnd() < 0.7 ? 3.1 + g.rnd() * 0.5 : d.p.id === 'p_old' || d.p.id === 'p_lady' ? 0.95 + g.rnd() * 0.25 : 1.2 + g.rnd() * 0.45; const i = clamp(d.k, 0, d.e.p.length - 2); d.seg = d.dir > 0 ? i + 1 : i; const t = d.e.p[d.seg]; d.p.yaw = Math.atan2(t[0] - q.x, t[1] - q.z); d.p.place(d.p.p.x, d.p.p.y, d.p.p.z, d.p.yaw); if (d.pace < 2 && g.rnd() < 0.16) d.p.an.hold = 'celular'; else if (g.rnd() < 0.1 && d.pace < 2) { d.p.an.hold = 'sacola'; d.p.itemTint = 0xcaa56a; } }
  /** A place on a pavement: the closest one, or any one between two distances that pleases. */
  trilha(x: number, z: number, r0 = 0, r1 = 0, bom?: (x: number, z: number) => boolean): Pt | null { let b: Pt | null = null, bd = 1e9; if (r1) { const L: Pt[] = []; this.pts.near(x, z, r1, (q) => { const d = Math.hypot(q.x - x, q.z - z); if (d > r0 && d < r1) L.push(q); }); for (let i = 0; i < 6 && L.length; i++) { const q = L[(this.g.rnd() * L.length) | 0]; if (!bom || bom(q.x, q.z)) { b = q; break; } } } else for (const r of [20, 60, 130]) { this.pts.near(x, z, r, (q) => { const l = (q.x - x) ** 2 + (q.z - z) ** 2; if (l < bd) { bd = l; b = q; } }); if (b) break; } if (!b) return null; const [px, pz, k] = this.noCaminho(b); return { ...(b as Pt), x: px, z: pz, k }; }
  /** Somebody close by with time for a dog. */
  amigavel(x: number, z: number, r: number): Person | null { for (const [p, d] of this.map) { if ((d.st !== 'anda' && d.st !== 'parado') || d.loop === 'sentado' || d.loop === 'deitado' || d.loop === 'toca' || d.home?.festa || d.stay || p.auto || p.down || p.dist > 45 || p.id === 'p_run' || p.an.conviva || Math.hypot(p.p.x - x, p.p.z - z) > r) continue; this.vacate(d); d.loop = ''; d.st = 'agrada'; d.t = 14; return p; } return null; }
  /** The dog has had enough. */
  soltou(p: Person) { const d = this.map.get(p); if (d?.st === 'agrada') this.calm(d); }
  /** Steps back onto the closest pavement. */
  private rejoin(d: Ped) { let b: Pt | null = null, bd = 1e9; const p = d.p.p; for (const r of [20, 60, 120]) { this.pts.near(p.x, p.z, r, (q) => { const l = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (l < bd) { bd = l; b = q; } }); if (b) break; } if (b) { const yaw = d.p.yaw; this.onto(d, b); d.p.yaw = yaw; d.p.an.hold = ''; } else { d.st = 'parado'; d.t = 20; d.loop = 'cintura'; } }
  /** Only street seats own the floor here. Indoor characters manage their own floor. */
  private vacate(d: Ped) {
    if (!d.home) return;
    if (d.home.loop === 'sentado') {
      d.p.andar = null;
      d.p.an.assento = null;
      d.p.an.mesa = 0;
      if (d.p.an.loop === 'sentado') d.p.an.loop = '';
      d.loop = '';
    }
    this.usedStand.delete(d.home);
    d.home = null;
  }
  private calm(d: Ped) { if (d.par) { /* the other one leaves soon after */ const o = d.par; d.par = o.par = null; if (o.st === 'parado') o.t = Math.min(o.t, 0.4 + this.g.rnd() * 1.6); } d.p.an.vez = 0; d.p.an.loop = ''; d.p.an.hold = ''; d.from = null; if (d.eye) { d.eye = null; d.p.watch(null); } this.vacate(d); this.rejoin(d); }

  private think(p: Person, d: Ped, dt: number) {
    const g = this.g, L = d.legs, me = g.player.me, an = p.an; d.t -= dt; d.cool -= dt; d.hitT -= dt; if (p.dead) return; if (p.down) { if (p.rag && p.rag.still > 0.8 && p.downT > 1.6 + d.brave * 1.6) { p.rise(); if (d.st !== 'briga') { d.st = 'foge'; d.t = 8 + d.brave * 6; if (!d.from) { d.tx = me.p.x; d.tz = me.p.z; } } } else if (p.frozen && p.downT > 6) p.rise(); p.downT += p.frozen ? dt : 0; return; } if (p.riseT > 0.3) return;
    const scared = d.st === 'foge' || d.st === 'medo' || d.st === 'briga'; p.mood(scared ? -0.8 : d.st === 'olha' ? -0.2 : 0.15, dt); if (d.st !== 'briga' && d.st !== 'desvia') this.dodge(p, d);
    if (d.home?.loop === 'sentado') {
      if (d.st !== 'parado') this.vacate(d);
      else if (d.home.apoio?.down || between(p.p, d.home) > 0.12) this.calm(d);
    }
    switch (d.st) {
      case 'anda': this.stroll(p, d, dt); break;
      case 'parado': L.stop(); an.loop = d.loop; if (d.home?.gira) { /* like a screw: a few turns one way, a few the other */ p.yaw += d.home.gira * Math.tanh(3 * Math.sin(g.time * 0.62 + d.home.x * 1.7)) * dt; if (p.an.look) p.watch(null); if (d.t < 0 && !d.stay) this.calm(d); break; } if (d.eye) { if (d.eye.gone || between(d.eye.p, p.p) > 26) { d.eye = null; p.watch(null); } else { p.watch(d.eye.headPos(VT)); break; } } if (d.t < 0 && d.loop !== 'deitado' && d.loop !== 'sentado' && !d.stay) this.calm(d); if (p.dist < 7 && !g.player.auto && d.loop !== 'deitado') p.watch(me.headPos(VT)); else if (p.an.look) p.watch(null); break;
      case 'espera': L.stop(); if (!an.loop) an.loop = d.brave > 0.5 ? 'cintura' : 'bracos'; this.stroll(p, d, dt); break;
      case 'desvia': if (d.t < 0) { d.st = d.fleeT > 0 ? 'foge' : 'anda'; d.t = d.fleeT; if (d.st === 'anda') this.rejoin(d); } else L.go(d.tx, d.tz); break;
      case 'foge': { an.loop = ''; an.hold = ''; const s = d.from && !d.from.gone ? d.from.p : { x: d.tx, z: d.tz }; const l = Math.hypot(p.p.x - s.x, p.p.z - s.z); L.flee(s.x, s.z, (p.id === 'p_old' || p.id === 'p_lady' ? 3.6 : 5.2) + d.brave, dt); if ((d.t < 0 && l > 24) || l > 85 || d.t < -14) this.calm(d); break; }
      case 'medo': L.stop(); an.loop = d.aimed > 0 ? 'maos' : 'medo'; d.aimed -= dt; p.face(Math.atan2(me.p.x - p.p.x, me.p.z - p.p.z), dt, 4); if (d.t < 0) { d.st = 'foge'; d.t = 7; d.from = me; } break;
      case 'olha': { L.stop(); if (d.eye && !d.eye.gone) { d.tx = d.eye.p.x; d.tz = d.eye.p.z; p.watch(d.eye.headPos(VT)); } an.loop = d.eye && !d.film ? (d.brave > 0.5 ? 'cintura' : 'bracos') : ''; an.hold = d.eye && !d.film ? '' : 'filmar'; p.face(Math.atan2(d.tx - p.p.x, d.tz - p.p.z), dt, 4); if (d.t < 0) this.calm(d); break; }
      case 'agrada': L.stop(); an.loop = ''; an.hold = ''; if (d.t < 0) this.calm(d); break;
      case 'liga': L.stop(); an.loop = ''; an.hold = 'ligar'; if (d.t < 0) this.calm(d); break;
      case 'briga': this.fight(p, d, dt); break;
      case 'volta': { const a = d.owner; if (!a || a.gone || a.v.dead || a.driver || a.role !== 'parado') { d.owner = null; this.calm(d); break; } ladoDe(a, p.p); const q = a.door(0, VT); if (L.toward(q.x, q.z, 2, dt, 0.5) < 0.8 || d.t < -8) { d.owner = null; an.hold = ''; an.loop = ''; this.map.delete(p); g.traffic?.resume(a, p); } break; }
    }
    if (L.stuck > 1.6) { L.stuck = 0; if (d.st === 'anda' || d.st === 'espera') { d.dir = -d.dir; d.seg = clamp(d.seg + d.dir, 0, (d.e?.p.length ?? 1) - 1); } else if (d.st === 'foge' && d.brave < 0.6) { d.st = 'medo'; d.t = 5; } }
    if (this.map.has(p)) L.step(dt);
  }
  private stroll(p: Person, d: Ped, dt: number) {
    const g = this.g, e = d.e; if (!e) { this.rejoin(d); return; } const P = e.p, t = P[d.seg], a = P[clamp(d.seg - d.dir, 0, P.length - 1)], dx = t[0] - a[0], dz = t[1] - a[1], l = Math.hypot(dx, dz) || 1, cross = e.cross >= 0, room = e.f?.[d.seg], want = cross ? d.lat * 0.6 : d.lat, lat = room ? clamp(want, room[0], room[1]) : want, x = t[0] + (dz / l) * lat * d.dir, z = t[1] - (dx / l) * lat * d.dir, ex = x - p.p.x, ez = z - p.p.z, far = Math.hypot(ex, ez);
    if (cross && d.st === 'espera') { if (this.safe(e, p)) { d.st = 'anda'; p.an.loop = ''; } else return; }
    if (far < (room && room[1] - room[0] < 1.1 ? 0.35 : 0.7) || (ex * dx + ez * dz) * 1 < 0 && far < 2.4) { const n = d.seg + d.dir; d.lo = 1e9; d.sem = 0; if (n >= 0 && n < P.length) { d.seg = n; /* one waits at the kerb, in front of the zebra */ if (cross && n === (d.dir > 0 ? e.beira + 1 : e.beira) && !this.safe(e, p)) d.st = 'espera'; } else this.next(d); return; }
    /* two who meet where there is room for one: sooner or later one of them turns back */ if (far < d.lo - 0.08) { d.lo = far; d.sem = 0; } else if ((d.sem += dt) > 2 + d.brave * 2.5) { d.sem = 0; d.lo = 1e9; d.dir = -d.dir; d.seg = clamp(d.seg + d.dir, 0, P.length - 1); return; }
    let s = d.pace; if (cross) s = Math.max(s, 1.6); if (g.env.rain > 0.4) s = Math.max(s, 2.6); let vx = (ex / far) * s, vz = (ez / far) * s; if (p.dist < 40) for (const q of g.people) { if (q === p || !aPe(q) || Math.abs(q.p.y - p.p.y) > 1.45) continue; const ox = q.p.x - p.p.x, oz = q.p.z - p.p.z, o = ox * ox + oz * oz; if (o > 2.6 || o < 1e-4) continue; const ahead = ox * vx + oz * vz; if (ahead < 0) continue; const side = ox * vz - oz * vx > 0 ? -1 : 1, k = (1 - o / 2.6) * 1.1; vx += (vz / s) * side * k; vz -= (vx / s) * side * k; } d.legs.go(vx, vz);
  }
  private next(d: Ped) {
    const g = this.g, n = g.net, e = d.e!, node = d.dir > 0 ? e.b : e.a, L = n.walkAdj[node]; let best = -1, bw = -1; for (const k of L) { const w = n.walks[k]; if (w === e && L.length > 1) continue; const s = g.rnd() * (w.cross >= 0 ? 0.62 : 1); if (s > bw) { bw = s; best = k; } } if (best < 0) { d.dir = -d.dir; d.seg = clamp(d.seg + d.dir, 0, e.p.length - 1); return; } const w = g.lay.calcadas.caminho(best); d.e = w; d.dir = w.a === node ? 1 : -1; d.seg = d.dir > 0 ? Math.min(1, w.p.length - 1) : Math.max(0, w.p.length - 2);
  }
  /** Green for pedestrians and nobody racing towards the crossing. */
  safe(w: WalkEdge, p?: Person): boolean { const g = this.g; if (!g.net.walkSignal(w.cross, g.time)) return false; const m = w.p[w.beira], q = w.p[w.beira + 1], cx = (m[0] + q[0]) / 2, cz = (m[1] + q[1]) / 2; for (const a of g.autos) { if (a.gone) continue; const b = a.v.b, s = a.v.speedAbs; if (s < 2.5) continue; const dx = cx - b.p.x, dz = cz - b.p.z, d = Math.hypot(dx, dz); if (d < 7 + s * 1.9 && (dx * b.v.x + dz * b.v.z) / (d * s) > 0.6) return false; } void p; return true; }
  /** Jumps out of the way of a car. */
  private dodge(p: Person, d: Ped) {
    if (p.dist > 70 || d.cool > 0) return; const g = this.g; for (const a of g.autos) { const s = a.v.speedAbs; if (a.gone || s < 4.2) continue; const b = a.v.b, dx = p.p.x - b.p.x, dz = p.p.z - b.p.z, r = 4 + s * 1.15; if (dx * dx + dz * dz > r * r || Math.abs(p.p.y - b.p.y) > 3) continue; const al = (dx * b.v.x + dz * b.v.z) / s, lt = (dx * b.v.z - dz * b.v.x) / s, w = Math.min(a.v.model.W, 3) / 2 + 0.75; if (al < 0 || Math.abs(lt) > w) continue; d.cool = 1.1; if (a.role === 'transito' && a.brain && s < 9 && al > 5) continue; if (d.brave * 0.5 + 0.35 < g.rnd() * 0.55 && al < 9) return; const k = lt >= 0 ? 1 : -1, v = 5.4; d.tx = (b.v.z / s) * k * v; d.tz = (-b.v.x / s) * k * v; d.st = 'desvia'; d.t = 0.55 + w * 0.18; d.fleeT = s > 11 && a === g.player.auto ? 5 : 0; if (a === g.player.auto) this.speak(p, 'carro', 0.6); g.audio?.voice(p, 'susto'); return; }
  }
  private fight(p: Person, d: Ped, dt: number) {
    const g = this.g, q = d.from; if (!q || q.dead || q.gone || d.t < 0 || (q.auto && between(q.p, p.p) > 5) || between(p.p, q.p) > 26) { this.calm(d); return; } const l = between(p.p, q.p); p.an.loop = ''; p.an.hold = ''; d.legs.free = l > 2.2; if (l > 1.15) d.legs.toward(q.p.x, q.p.z, l > 4 ? 4.6 : 2.4, dt, 0.9); else d.legs.stop(); if (l < 2.4) p.face(Math.atan2(q.p.x - p.p.x, q.p.z - p.p.z), dt, 9); if (l < 1.45 && d.hitT < 0 && !q.down && !p.an.busy && p.stun <= 0) { d.hitT = 0.95 + g.rnd() * 0.8; p.an.play(g.rnd() < 0.5 ? 'soco1' : 'soco2'); g.combat.after(0.2, () => { if (!p.down && !p.gone) g.combat.melee(p, 1.35, 7, false); }); } if (p.hp < 32) { d.st = 'foge'; d.t = 9; }
  }

  // ---- what happens around them
  speak(p: Person, k: string, chance = 1) { const g = this.g; if (p.dist > 16 || g.time - this.sayAt < 2.2 || g.rnd() > chance || p.dead) return; const L = RUA[k]; if (!L) return; this.sayAt = g.time; const l = lineOf(L, p.n, () => g.rnd()), s = tr([l[1], l[2], l[3]]); p.say(Math.max(0.7 + s.length * 0.05, g.audio?.dub.secs(p.female ? 'f' : 'm', l[1]) ?? 0), l[1]); g.hud?.bubble(p, s); g.audio?.shout(p, l[1], 'fala'); }
  private greet() { const g = this.g, P = g.player; if (P.auto || P.me.down || g.time - this.sayAt < 9 || g.police!?.level > 0) return; for (const [p, d] of this.map) if (p.dist < 9 && between(p.p, P.pos) < 2.6 && (d.st === 'parado' || d.st === 'anda') && d.loop !== 'deitado' && !P.aiming) { if (g.rnd() < 0.02) this.speak(p, g.env.weather === 'temporal' || g.env.weather === 'chuva' ? 'chuva' : 'oi'); } }
  noise(x: number, z: number, r: number, by: Person | null) {
    this.g.mercado?.susto(x, z, r); this.g.upa?.susto(x, z, r);
    const g = this.g; for (const [p, d] of this.map) { if (p.auto || p.down || d.st === 'briga') continue; const l = Math.hypot(p.p.x - x, p.p.z - z); if (l > r) continue; if (d.st === 'foge' || d.st === 'medo') { d.t = Math.max(d.t, 6); continue; } const u = g.rnd(); d.tx = x; d.tz = z; d.from = by; if (l > 22 && u < 0.22) { d.st = 'olha'; d.t = 5 + g.rnd() * 6; this.speak(p, 'filma', 0.5); } else if (l < 14 && u > 0.76) { d.st = 'medo'; d.t = 4 + g.rnd() * 5; } else { d.st = 'foge'; d.t = 7 + g.rnd() * 9; this.speak(p, 'foge', 0.5); if (l < 20) g.audio?.voice(p, 'grito'); } this.vacate(d); } g.traffic?.panic(x, z, r * 0.55);
  }
  /** Something nobody expects goes by: heads turn, phones come out, somebody has to say something. */
  gawk(who: Person, r: number, line: string) {
    const g = this.g; for (const [p, d] of this.map) { if (d.saw === who.n || p.auto || p.down || (d.st !== 'anda' && d.st !== 'parado')) continue; const l = between(p.p, who.p); if (l > r || !g.sees(p.p, who.p)) continue; d.saw = who.n; if (g.rnd() < 0.12) continue; d.eye = who; if (d.loop !== 'sentado' && d.loop !== 'deitado' && !d.stay) { this.vacate(d); d.st = 'olha'; d.film = g.rnd() < 0.5; d.t = 4 + g.rnd() * 5; } this.speak(p, line, 0.85); }
  }
  hurt(p: Person, by: Person | null, how: string) { const d = this.map.get(p); if (!d || p.dead || !by) return; const fist = how === 'soco'; d.from = by; this.vacate(d); if (fist && d.brave > 0.55 && p.hp > 35) { if (d.st !== 'briga') { d.st = 'briga'; d.t = 26; this.speak(p, 'briga'); } } else { d.st = 'foge'; d.t = 12; } for (const [q, e] of this.map) if (q !== p && (e.st === 'anda' || e.st === 'parado') && between(q.p, p.p) < 13 && !q.auto) { const u = this.g.rnd(); e.tx = p.p.x; e.tz = p.p.z; e.from = by; if (u < 0.3) { e.st = 'olha'; e.t = 7; this.speak(q, 'filma', 0.4); } else if (u < 0.75) { e.st = 'foge'; e.t = 8; } else { e.st = 'liga'; e.t = 6; } } }
  died(p: Person, by: Person | null) { const d = this.map.get(p); if (d) this.vacate(d); this.noise(p.p.x, p.p.z, 18, by); }
  angry(p: Person) { return this.map.get(p)?.st === 'briga'; }
  threat(p: Person, dt: number) { const d = this.map.get(p); if (!d || d.st === 'briga' || p.dist > 22) return; d.aimed = 0.6; if (d.st !== 'medo') { d.st = 'medo'; d.t = 3.5 + this.g.rnd() * 3; p.an.hold = ''; this.speak(p, 'medo'); this.vacate(d); } else d.t = Math.max(d.t, 1.5); void dt; }
  /** Somebody thrown out of a car or caught up in events becomes a passer-by. */
  adopt(p: Person, by: Person) { p.tag = 'civil'; const d = this.add(p); d.from = by; d.st = d.brave > 0.7 && !by.armed ? 'briga' : 'foge'; d.t = d.st === 'briga' ? 14 : 10; this.speak(p, 'roubo'); }
  /** A driver gets out to complain about a crash. */
  confront(p: Person, a: Auto) { p.tag = 'civil'; const g = this.g, d = this.add(p); d.owner = a; a.keep = true; d.st = 'briga'; d.brave = 0.9; d.from = g.player.me; d.t = 4 + g.rnd() * 5; this.speak(p, 'batida'); g.combat.after(12, () => { if (!p.gone && !p.dead && !p.down && !a.gone && a.driver === null && a.role === 'parado' && between(p.p, a.v.b.p) < 45) { const e = this.map.get(p); if (e) { e.st = 'volta'; e.t = 6; e.owner = a; } } a.keep = false; }); }
  nudge(p: Person, _a: Auto) { const d = this.map.get(p); if (d && d.cool < 0) { d.cool = 2; this.speak(p, 'empurra', 0.7); } }
  /** Bumped into on foot. */
  shove(p: Person) { const d = this.map.get(p); if (!d || d.cool > 0) return; d.cool = 3; this.speak(p, 'empurra', 0.8); }
  /** Phones the police. */
  phone(p: Person, t: number) { const d = this.map.get(p); if (!d || p.auto || d.st === 'briga') return; this.vacate(d); if (d.st === 'foge' || d.st === 'medo') return; d.st = 'liga'; d.t = t; d.legs.stop(); p.an.loop = ''; }
  /** Being threatened makes a witness hang up. */
  scaredBy(p: Person) { return this.map.get(p)?.st === 'medo'; }
  clear(x: number, z: number, r: number) { for (const [p, d] of [...this.map]) if (Math.hypot(p.p.x - x, p.p.z - z) < r) { this.vacate(d); this.g.dismiss(p); this.map.delete(p); } }
  reset() { this.clear(this.g.player.x, this.g.player.z, 1e9); void sat; void wrapPi; }
}
const VT = { x: 0, y: 0, z: 0 };
import { PREFABS } from '../world/layout.ts';
const PF: Record<string, number> = Object.fromEntries(['loj_a', 'loj_b', 'loj_c'].map((k) => [k, PREFABS[k].d]));
