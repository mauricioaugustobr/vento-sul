// Juvenal, the horse who rides a bicycle. He turns up now and then, keeps to the right, stops at red lights and rings his bell. Nobody knows why.
import type { Auto } from '../actors/auto.ts';
import { Driver, cyclist } from '../actors/driver.ts';
import { Boarding, ladoDe } from '../actors/embarque.ts';
import { Legs, between } from '../actors/legs.ts';
import type { Person } from '../actors/person.ts';
import type { Bike } from '../physics/bike.ts';
import type { Vec } from '../physics/world.ts';
import type { Line } from '../story/run.ts';
import type { Game } from './game.ts';

const A: Vec = { x: 0, y: 0, z: 0 };
/** What the two say the first times they meet him. */
const TALK: Line[][] = [
  [['teo', 'Nando… me diz que você também tá vendo um cavalo de bicicleta.', 'Nando… tell me you can also see a horse on a bicycle.', 'Nando… dime que tú también ves un caballo en bicicleta.'], ['nando', 'Tô vendo. E ele deu sinal com a pata antes de virar.', 'I see him. And he signalled with his hoof before turning.', 'Lo veo. Y avisó con la pata antes de doblar.']],
  [['nando', 'Olha lá o Juvenal de novo!', 'Look, there goes Juvenal again!', '¡Mira, otra vez Juvenal!'], ['teo', 'Ele pedala melhor que você, viu?', 'He rides better than you, you know.', 'Pedalea mejor que tú, ¿eh?']],
  [['teo', 'Quem será que enche o pneu dele?', 'I wonder who pumps up his tyres.', '¿Quién le inflará las llantas?'], ['nando', 'Tem coisa que é melhor não perguntar.', 'Some things are better left unasked.', 'Hay cosas que es mejor no preguntar.']],
];

export class Juvenal {
  g: Game; a: Auto | null = null; p: Person | null = null; state: 'fora' | 'pedala' | 'caido' | 'volta' | 'sobe' = 'fora'; /** seconds until he comes by again */ wait = 70; /** seconds the player has seen him this time */ met = 0; /** seconds the player has kept him company */ with = 0; private D: Driver | null = null; private legs: Legs | null = null; private B: Boarding | null = null; private bell = 3; private neigh = 12; private look = 0; private age = 0; private gift = false; private told = 0; /** seconds next to the bicycle without getting to its side */ private preso = 0;
  constructor(g: Game) { this.g = g; this.wait = 55 + g.rnd() * 60; }

  /** Free roam only, and never while something serious goes on. */
  private get calm() { const g = this.g; return !g.dir?.run && !g.dir?.quiet && !g.dir?.ending && !g.player.me.dead; }
  update(dt: number) {
    const g = this.g; if (this.state === 'fora') { if (!this.calm) return; if ((this.wait -= dt) <= 0) this.wait = this.arrive() ? 0 : 6; return; }
    const p = this.p!, a = this.a!, P = g.player, d = between(p.p, P.pos); this.age += dt; if (p.gone || a.gone) { this.leave(); return; }
    const seen = d < 34 && !p.down && g.onScreen(p.p.x, p.p.y + 1.6, p.p.z, 1) && g.sees(g.eye, p.p, 0, 1.6); if (seen) { const was = this.met; this.met += dt; if (was < 0.7 && this.met >= 0.7) this.greet(); }
    if (d > 250 || (d > 95 && this.met > 0 && this.age > 40 && g.unseen(p.p.x, p.p.y + 1, p.p.z, 3)) || (this.age > 260 && d > 60 && g.unseen(p.p.x, p.p.y + 1, p.p.z, 3)) || g.sea.isWater(p.p.x, p.p.z) || (g.dir?.run && d > 40 && g.unseen(p.p.x, p.p.y + 1, p.p.z, 3))) { this.leave(); return; }
    p.mood(this.state === 'pedala' ? 0.4 : -0.4, dt); this.watch(dt, d); if ((this.look -= dt) <= 0) { this.look = 0.4; if (p.v && !p.down) g.peds?.gawk(p, 21, 'cavalo'); }
    if (this.state === 'pedala') this.ride(dt, d); else this.afoot(dt, d);
  }
  private watch(dt: number, d: number) { const g = this.g, p = this.p!, P = g.player; if (p.down) return; if (d < 17 && !P.me.hidden) { const h = P.me.headPos(A); p.watch(h); } else if (p.an.look) p.watch(null); void dt; }
  /** First good look at him. */
  private greet() {
    const g = this.g, S = g.player.stats; S.juvenal = (S.juvenal ?? 0) + 1; if (S.juvenal === 1) g.hud?.toast(['Juvenal', 'Juvenal', 'Juvenal'], ['O cavalo ciclista de São Telmo. Ninguém sabe de onde ele veio.', 'São Telmo’s cycling horse. Nobody knows where he came from.', 'El caballo ciclista de São Telmo. Nadie sabe de dónde salió.'], 'cavalo'); this.ring(); this.call(0.4);
    const l = TALK[this.told]; if (l && g.par && !g.par.away && between(g.par.p.p, g.player.pos) < 9 && !g.police?.level) { this.told++; g.papo.say(l); }
  }
  ring() { const q = this.p!.p; this.g.audio?.at('campainha', q.x, q.y + 1, q.z, 0.9, 0.98 + this.g.rnd() * 0.05, 70); this.bell = 6 + this.g.rnd() * 9; }
  call(after = 0, n = 'relincho') { const g = this.g, f = () => { const p = this.p; if (!p || p.gone) return; const h = p.headPos(A); g.audio?.at(n, h.x, h.y, h.z, 1, 0.94 + g.rnd() * 0.12, 95); p.say(n === 'relincho' ? 1.5 : 0.5); }; if (after > 0) g.combat.after(after, f); else f(); this.neigh = 14 + g.rnd() * 22; }

  private ride(dt: number, d: number) {
    const g = this.g, a = this.a!, p = this.p!, D = this.D!, P = g.player, near = d < 60; this.bell -= dt; this.neigh -= dt; if (near && this.bell <= 0) this.ring(); if (near && this.neigh <= 0) this.call(0, g.rnd() < 0.5 ? 'relincho' : 'bufa'); if (P.auto && P.auto.horn > 0 && d < 28 && this.neigh > 1.6 && this.neigh < 12) this.call(0.35);
    if (D.mode !== 'fugir' && D.dest && (d < 46 || D.mode === 'parar')) { D.set('transito'); D.dest = null; D.route = []; cyclist(D, a, 6.2); } if (D.mode === 'transito') D.top = 6.2; if (a.v.dead) { this.leave(); return; }
    if ((a.v as Bike).fallen || a.driver !== p) { if (a.driver === p) this.tossed(); this.state = 'caido'; return; }
    // company: riding along beside him for a while makes him a friend
    const same = d < 13 && a.v.speedAbs > 2 && Math.hypot((P.auto?.v.b.v.x ?? P.walker.v.x) - a.v.b.v.x, (P.auto?.v.b.v.z ?? P.walker.v.z) - a.v.b.v.z) < 4; this.with = Math.max(0, this.with + (same ? dt : -dt * 0.4)); if (!this.gift && this.with > 12) { this.gift = true; P.money += 300; g.hud?.toast(['Juvenal gostou da companhia', 'Juvenal enjoyed the company', 'A Juvenal le gustó la compañía'], ['Caiu dinheiro da cestinha: R$ 300', 'Money fell out of the basket: R$ 300', 'Cayó dinero de la canasta: R$ 300'], 'cavalo'); g.audio?.ui('caixa'); this.ring(); this.call(0.5); }
    if (D.stuckT > 11) { if (g.unseen(p.p.x, p.p.y + 1, p.p.z, 3)) this.leave(); else if (D.stuckT > 24) { const o = g.net.nearestLane(p.p.x, p.p.z, [a.v.b.f.x, a.v.b.f.z], 60); if (o) { D.lane = o.lane; D.s = o.s; D.stuckT = 0; D.off = D.offT = D.side; } } }
  }
  private tossed() { const g = this.g, a = this.a!, p = this.p!; if (a.driver === p) g.toss(a); a.locked = false; this.call(0.15); }
  /** On his four… two feet: gets up, fetches the bicycle and rides away from the trouble. */
  private afoot(dt: number, d: number) {
    const g = this.g, a = this.a!, p = this.p!, L = (this.legs ??= new Legs(g, p)); if (p.down) { if (p.rag && ((p.rag.still > 0.5 && p.downT > 1.5) || p.downT > 7)) { p.rise(); this.call(0.8, 'bufa'); } else if (p.frozen && p.downT > 3) p.rise(); p.downT += p.frozen ? dt : 0; return; } if (p.riseT > 0.2) { L.stop(); return; }
    if (this.state === 'sobe') { const B = this.B!; B.tick(dt); if (!B.done) return; B.end(); this.B = null; a.board(p, 0); p.an.ease(0.25); a.locked = true; const D = (this.D = new Driver(g, a, g.traffic!.J)); D.set('fugir'); D.scareT = 9; cyclist(D, a, 11); a.brain = D; if (!D.locate(60)) { this.leave(); return; } this.state = 'pedala'; this.ring(); return; }
    const taken = !!a.driver || a.v.dead || g.sea.isWater(a.v.b.p.x, a.v.b.p.z); if (taken || this.state === 'caido') { if (this.state === 'caido') { this.state = 'volta'; this.preso = 0; if (taken) this.call(0.2); } }
    if (taken) { /* the bicycle is gone: he trots off, offended */ L.flee(g.player.x, g.player.z, 4.4, dt); L.step(dt); if (d > 45 && g.unseen(p.p.x, p.p.y + 1, p.p.z, 2)) this.leave(); return; }
    const v = a.v as Bike; if (v.fallen && a.v.speedAbs < 1 && between(p.p, v.b.p) < 2.2) { v.raise(); ladoDe(a, p.p); } const q = a.door(0, A), r = L.toward(q.x, q.z, 3.6, dt, 0.35); L.step(dt); if (!v.fallen && between(p.p, v.b.p) < 1.9) this.preso += dt; /* fallen right behind it, the bicycle itself is in his way: he climbs on from where he is */ if (!v.fallen && (r < 0.7 || this.preso > 2.6) && v.speedAbs < 0.6) { L.stop(); this.state = 'sobe'; this.B = new Boarding(p, a, 0, false, 1.1); }
  }

  /** Looks for a street nearby, out of sight, from which he will ride towards the player. */
  private arrive(): boolean {
    const g = this.g, P = g.player.pos, n = g.net, T = g.traffic; if (!T || P.y - Math.max(0, g.ter.y(P.x, P.z)) > 25 || g.sea.isWater(P.x, P.z) || (g.player.auto?.v.speedAbs ?? 0) > 26) return false; let lane = -1, s = 0, bw = 0; const o = [0, 0, 0, 0, 0];
    T.pts.near(P.x, P.z, 170, (q) => { if (q.cls !== 'av' && q.cls !== 'rua') return; const dx = P.x - q.x, dz = P.z - q.z, d = Math.hypot(dx, dz); if (d < 62 || d > 170) return; const L = n.lanes[q.lane], e = n.edges[L.edge]; if (L.idx !== e.c.lanes / 2 - 1) return; n.laneAt(q.lane, q.s, o); const to = (dx * o[3] + dz * o[4]) / d; if (to < 0.15 || (d < 150 && !g.unseen(q.x, q.y + 1.2, q.z, 3)) || g.autos.some((a) => !a.gone && Math.hypot(a.v.b.p.x - q.x, a.v.b.p.z - q.z) < 9)) return; const w = (0.4 + to) * (1.6 - d / 170) * (0.5 + g.rnd()); if (w > bw) { bw = w; lane = q.lane; s = q.s; } });
    if (lane < 0) return false; this.enter(lane, s); this.D!.goTo(P.x, P.z, null, 'rota'); cyclist(this.D!, this.a!, 7); return true;
  }
  /** Puts him on a lane at once. */
  enter(lane: number, s: number) {
    const g = this.g, o = g.net.laneAt(lane, s), side = -(g.net.edges[Math.max(0, g.net.lanes[lane].edge)].c.lane / 2 - 0.5), x = o[0] + o[4] * side, z = o[2] - o[3] * side, yaw = Math.atan2(o[3], o[4]), a = g.auto('magrela', x, o[1] + 0.06, z, yaw, { c1: 0x2f8f4e, c2: 0xf2c230, role: 'figura', tag: 'juvenal' }), p = g.person('cavalo', x, o[1], z, yaw, {}, 'juvenal'); a.locked = true; a.keep = true; a.v.frail = 0.2; p.invincible = true; p.name = 'Juvenal'; a.board(p, 0); p.an.ease(0); a.v.b.b.setLinvel({ x: o[3] * 5, y: 0, z: o[4] * 5 }, true); for (const w of (a.v as Bike).wheels) w.om = 5 / w.d.r;
    const D = new Driver(g, a, g.traffic!.J); D.lane = lane; D.s = s; cyclist(D, a, 6.2); a.brain = D; this.a = a; this.p = p; this.D = D; this.legs = null; this.B = null; this.state = 'pedala'; this.met = this.with = this.age = 0; this.gift = false; this.bell = 2 + g.rnd() * 3; this.neigh = 9 + g.rnd() * 9;
  }
  /** Gone for a while; sooner back when nobody got to see him. */
  leave() { const g = this.g, a = this.a, p = this.p, had = this.met > 0.7; this.state = 'fora'; this.a = this.p = null; this.D = null; this.B = null; this.legs = null; if (p) { p.boarding = null; g.dismiss(p); } if (a && a !== g.player.auto) { g.traffic?.J.free(a.n); g.scrap(a); } else if (a) { a.tag = ''; a.keep = false; } this.wait = had ? 210 + g.rnd() * 240 : 35 + g.rnd() * 30; }
}
