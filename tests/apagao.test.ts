// The lights go out: the bang, the call with its queue and its protocol, the crew with the ladder, and what cancels it all.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Game } from '../src/game/game.ts';
import type { Trafo } from '../src/game/apagao.ts';
import { ZONAS, zonaDe } from '../src/world/map.ts';
import { newGame, run } from './headless.ts';

let g: Game; const A = () => g.apagao, flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
/** A pole with a transformer beside a long lane, in the zone of that name. */
function poste(nome: string): Trafo { const z = ZONAS.find((q) => q.nome === nome)!; return g.lay.trafos.filter((t) => Math.abs(t.x - z.x) < z.hx - 30 && Math.abs(t.z - z.z) < z.hz - 20).find((t) => { const q = g.net.nearestLane(t.x, t.z, undefined, 40); return q && q.s > 34 && q.s < g.net.lanes[q.lane].len - 14; })!; }
/** Puts the player on the pavement a few steps from the pole. */
function perto(t: Trafo, d = 9) { const q = g.net.nearestLane(t.x, t.z, undefined, 40)!, o = g.net.laneAt(q.lane, q.s), x = t.x + o[3] * d, z = t.z + o[4] * d; g.player.warp(x, g.phys.floor(x, z, t.y + 2) + 0.1, z, 0); g.par?.join?.(); run(g, 0.4); }

describe('apagão', () => {
  beforeAll(async () => { g = await newGame(); const t = poste('Centro Novo'); g.spawnPlayer('teo', t.x + 6, t.y + 0.4, t.z + 6, 0, {}); run(g, 0.5); g.traffic!.density = 0; A().espera = 1e9; }, 60000);

  it('has poles with transformers in every part of town, each beside a street', () => { for (const z of ZONAS) { const n = g.lay.trafos.filter((t) => Math.abs(t.x - z.x) < z.hx && Math.abs(t.z - z.z) < z.hz); expect(n.length, z.nome).toBeGreaterThan(0); expect(zonaDe(z.x, z.z)?.nome ?? z.nome).toBe(z.nome); } for (const t of g.lay.trafos) expect(g.net.nearestLane(t.x, t.z, undefined, 40)).toBeTruthy(); expect(g.lay.inst.filter((i) => i.n === 'semaforo').length).toBe(g.lay.signals.length); });

  it('drives every small car of the company with an electrician and the ladder', () => { const T = g.traffic!, q = g.net.nearestLane(g.player.x, g.player.z, undefined, 200)!; T.density = 1; const luck = g.rnd; let n = 0; for (let i = 0; i < 400 && n < 3; i++) { (T as unknown as { spawn(p: object, v: object, f: boolean, h: boolean): void }).spawn(g.player.pos, { x: 0, z: 0 }, false, false); for (const a of [...T.cars]) { if (a.id === 'hum') { n++; expect(a.kit).toBe('escada'); expect(a.ladder).toBeTruthy(); expect(T.driver(a).id).toBe('p_eletrica'); } T.J.free(a.n); T.cars.splice(T.cars.indexOf(a), 1); g.scrap(a); } } void luck; void q; expect(n).toBe(3); T.density = 0; run(g, 0.1); for (const p of g.lay.parked.slice(0, 400)) void p; }, 60000);

  it('goes dark in one part of town, signals and all, and only there', () => {
    const t = poste('Centro Novo'); perto(t); expect(A().comeca()).toBe(true); run(g, 2.5); expect(A().fase).toBe('escuro'); expect(A().zona!.nome).toBe('Centro Novo'); expect(A().escuro(g.player.x, g.player.z)).toBe(true); expect(A().escuro(180, 370)).toBe(false); let dead = 0, live = 0; for (const n of g.net.nodes) if (n.sig) for (const { he } of n.out) { const s = g.net.signal(he ^ 1, 3); if (g.view.semLuz(n.x, n.z)) { expect(s).toBe(2); dead++; } else live++; } expect(dead).toBeGreaterThan(4); void live;
  });

  it('makes the caller listen, wait and write down a long number', () => {
    let L = A().disca(); expect(run(g, 40, () => L.st === 'menu' && !L.falando)).toBe(true); L.tecla('7'); expect(L.st).toBe('menu'); expect(run(g, 20, () => !L.falando)).toBe(true); L.tecla('1'); expect(L.st).toBe('fila'); expect(L.lugar).toBeGreaterThan(5); run(g, 4); L.desliga(); expect(A().fase).toBe('escuro'); run(g, 0.2); expect(A().linha).toBeNull();
    L = A().disca(); expect(run(g, 40, () => L.st === 'menu')).toBe(true); L.tecla('1'); const seen = new Set<number>(); expect(run(g, 90, () => { seen.add(L.lugar); return L.st === 'atende'; })).toBe(true); expect(seen.size).toBeGreaterThan(5); expect(run(g, 120, () => A().linha === null)).toBe(true); expect(L.n).toMatch(/^2026\d{7}$/); expect(L.lido).toBe(11); expect(A().protocolo).toBe(L.n); expect(A().fase).toBe('chamado'); expect(A().falta).toBeGreaterThan(90);
    // ringing again gives another number and nothing else
    const was = A().falta, M = A().disca(); expect(M.motivo).toBe('aberto'); expect(run(g, 40, () => M.st === 'menu')).toBe(true); M.tecla('1'); expect(run(g, 160, () => A().linha === null || A().fase !== 'chamado')).toBe(true); if (A().fase === 'chamado') expect(A().falta).toBeLessThan(was); expect(A().protocolos.length).toBe(2); expect(A().protocolos[1].n).not.toBe(L.n);
  }, 90000);

  it('sends two men, a ladder and, after a while, light', () => {
    if (A().equipe) { A().equipe!.st = 'fim'; run(g, 0.1); } A().cala(); const t = poste('Centro Novo'); perto(t, 12); expect(A().comeca(zonaDe(t.x, t.z), t)).toBe(true); run(g, 1.5); A().registra(); const q = g.net.nearestLane(t.x, t.z, undefined, 40)!, E = A().envia(q.lane, Math.max(4, q.s - 30)), seen: string[] = []; let top = 0, sparks = 0; expect(E.a.ladder).toBeTruthy(); expect(E.c.auto).toBe(E.a); expect(E.v.auto).toBe(E.a);
    const ok = run(g, 150, () => { if (seen[seen.length - 1] !== E.st) seen.push(E.st); if (E.st === 'mexe') { top = Math.max(top, E.c.p.y - t.y); sparks++; expect(E.c.an.body).toBe('degrau'); } return E.st === 'vao' || E.st === 'fim'; }); expect(ok, seen.join(' ')).toBe(true); for (const k of ['saem', 'olham', 'escada', 'leva', 'ergue', 'sobe', 'mexe', 'desce', 'dobra', 'traz', 'guarda', 'entram']) expect(seen, k).toContain(k); expect(top).toBeGreaterThan(2.4); expect(sparks).toBeGreaterThan(10); expect(A().fase).toBe('normal'); expect(A().escuro(t.x, t.z)).toBe(false); expect(E.a.ladder?.st).toBe('carro'); expect(E.c.auto).toBe(E.a); expect(E.v.auto).toBe(E.a); expect(flat(E.a.v.b.p, t)).toBeLessThan(16); g.player.warp(g.player.x + 300, 60, g.player.z, 0); expect(run(g, 30, () => A().equipe === null)).toBe(true);
  }, 120000);

  it('stops the lift at the next storey and leaves the stairs', () => {
    if (A().equipe) { A().equipe!.st = 'fim'; run(g, 0.1); } A().cala(); const E = g.predios, P = g.player, c = E.casas.find((k) => k.p.uso === 'lar' && k.p.n > 8 && zonaDe(k.x, k.z) && g.lay.trafos.some((t) => zonaDe(t.x, t.z) === zonaDe(k.x, k.z)))!, s = Math.sin(c.i.r), q = Math.cos(c.i.r), x = c.x + s * 3, z = c.z + q * 3; P.warp(x, g.phys.floor(x, z, c.i.y + 2) + 0.05, z, c.i.r + Math.PI); run(g, 0.8); expect(E.casa).toBe(c);
    // stands in the cabin at the ground floor and rides up; the power fails on the way
    const o = E.W(c.p.xk, E.planta.y(0), c.p.zk + 0.8); P.warp(o.x, o.y + 0.08, o.z, c.i.r + Math.PI); run(g, 0.3); E.chama(); expect(run(g, 40, () => E.em === 0 && E.porta === 1)).toBe(true); const w = E.W(c.p.xk, 0, c.p.zk - 0.95); P.control = false; P.script = { x: w.x, z: w.z, speed: 2.6 }; run(g, 5, () => !P.script); P.control = true; P.script = null; run(g, 0.3); expect(E.cabine).toBe(true); E.vai(c.p.n); expect(run(g, 14, () => E.fase === 'anda' && E.y - E.W(0, E.planta.y(0), 0).y > 7)).toBe(true); expect(A().comeca(zonaDe(c.x, c.z))).toBe(true); expect(run(g, 14, () => E.fase === 'parado' && E.porta === 1)).toBe(true); const k = E.nivel.k; expect(k).toBeGreaterThan(1); expect(k).toBeLessThan(c.p.n); expect(E.em).toBe(k); expect(Math.abs(P.y - E.W(0, E.nivel.y, 0).y)).toBeLessThan(0.3); expect(E.escuro).toBe(true);
    // no button helps, the stairs do
    E.vai(0); run(g, 1); expect(E.fase).not.toBe('anda'); E.escada(0); run(g, 2.5); expect(E.nivel.k).toBe(0); expect(Math.abs(P.y - E.W(0, E.nivel.y, 0).y)).toBeLessThan(0.3); expect(E.offer()?.name).toBeTruthy(); A().volta(); run(g, 1.5); expect(E.escuro).toBe(false); E.chama(); run(g, 0.2); expect(E.fase === 'anda' || E.fase === 'fecha').toBe(true);
  }, 60000);

  it('forgets about it when a mission begins', () => { const t = poste('Cidade Velha'); perto(t); expect(A().comeca()).toBe(true); run(g, 2); expect(A().escuro(t.x, t.z)).toBe(true); A().cala(); expect(A().fase).toBe('normal'); expect(A().escuro(t.x, t.z)).toBe(false); });
});
