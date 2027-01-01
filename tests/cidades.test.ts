// Every city one can travel to: it is built whole, its places can be reached, its people and cars live, and one can arrive and leave.
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { grupos } from '../src/core/assets.ts';
import { fresh, loadGame } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import { carimba, postaisDe } from '../src/game/passaporte.ts';
import type { Game } from '../src/game/game.ts';
import { acesso, naCidade } from '../src/world/mundo.ts';
import { parte, rotas, trajeto } from '../src/game/viagem.ts';
import { DESTINOS, destino, type Modo } from '../src/world/cidades/index.ts';
import { PREFABS } from '../src/world/layout.ts';
import { CIDADE } from '../src/world/map.ts';
import { PREDIOS } from '../src/world/predios.ts';
import { newGame as abrirJogo, run } from './headless.ts';
import { MODEL } from '../src/physics/specs.ts';

/** Check every destination, including quays that face north or east. */
function checkMarina(g: Game) {
  const lots = g.frota.lots.filter(l => l.v.key.startsWith('cais-'));
  if (!g.lay.spots.marina) {
    expect(lots).toHaveLength(0);
    return;
  }
  const [pier] = g.lay.cais;
  expect(g.lay.piers).toContain(pier);
  expect(lots.map(l => l.v.id).sort()).toEqual(['arraia', 'espuma']);
  const c = Math.cos(pier.r), s = Math.sin(pier.r);
  for (const { v } of lots) {
    const { W, L } = MODEL[v.id], dx = v.x - pier.x, dz = v.z - pier.z;
    expect(v.r).toBe(pier.r);
    expect(Math.abs(dx * c - dz * s) - (pier.w + W) / 2).toBeCloseTo(.5);
    expect(dx * s + dz * c).toBeLessThan(pier.len);
    for (const [key, spot] of Object.entries(g.lay.spots)) {
      if (/^(jet|lancha)\d+$/.test(key)) expect(Math.hypot(v.x - spot.x, v.z - spot.z), key).toBeGreaterThan(5);
    }
    // Keep enough water under the entire hull and through the end of the pier.
    let maxHeight = -Infinity;
    for (let z = -L / 2; z <= pier.len + 7 - (dx * s + dz * c); z++) {
      for (const x of [-W / 2, 0, W / 2]) {
        maxHeight = Math.max(maxHeight, g.ter.y(v.x + c * x + s * z, v.z - s * x + c * z));
      }
    }
    expect(maxHeight).toBeLessThan(-.7);
  }
}

const loja = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => loja.get(k) ?? null, setItem: (k: string, v: string) => { loja.set(k, v); }, removeItem: (k: string) => { loja.delete(k); } });
// A full run (without CI shards) opens hundreds of independent worlds
// in the same Rapier WASM instance. Match the browser's city teardown,
// even if an assertion fails or the test visits several destinations.
async function newGame(...args: Parameters<typeof abrirJogo>) {
  const g = await abrirJogo(...args);
  onTestFinished(() => {
    g.mundo.fechar();
    g.phys.ev.free();
    g.phys.w.free();
  });
  return g;
}
/** A game that has just arrived. */
async function chega(id: string, modo: Modo | '' = ''): Promise<Game> { const g = await newGame({}, 60, id), s = fresh(), z = g.lay.spots.zefa; g.spawnPlayer('teo', z.x, z.y, z.z, z.r); g.dir = new Director(g); s.cidade = id; s.chega = modo; s.money = 5000; if (modo === '') { s.x = z.x; s.y = z.y; s.z = z.z; } g.dir.load(s); return g; }

/** Tickets put a passenger in a real vehicle. Even at an accelerated pace
 * a browser may be closed before the first junction. */
function passageiro(g:Game){
  const b=g.mundo.bilhete!;
  expect(b.m).toBe(0);
  expect(loadGame()!.mundo?.bilhete?.para).toBe(b.para);
  expect(g.player.auto?.id).toBe('circular');
  expect(g.player.me.seat).toBe(1);
  const a=g.player.auto!,p={...a.v.b.p};
  b.ritmo=60;
  run(g,1);
  expect(b.m).toBeGreaterThan(0);
  expect(g.player.auto).toBe(a);
  expect(Math.hypot(p.x-a.v.b.p.x,p.z-a.v.b.p.z)).toBeGreaterThan(.1);
  g.dir!.store();
  expect(loadGame()!.mundo?.bilhete).toEqual(b);
}

/** On GitHub six machines share the cities. */
const [PARTE, DE] = (process.env.PARTE ?? '1/1').split('/').map(Number), minha = (id: string) => DESTINOS.findIndex((d) => d.id === id) % DE === PARTE - 1;
describe.each(DESTINOS.filter((d) => d.id !== 'saotelmo' && minha(d.id)).map((d) => d.id))('%s', (id) => {
  it('is built whole: every model is fetched, every great building found its place, nothing stands in the road', async () => {
    const g = await chega(id), L = g.lay, tem = new Set(grupos(id, CIDADE.dispensa, CIDADE.traz)); expect(CIDADE.id).toBe(id); expect(L.apertos, 'without room').toEqual([]); const falta = new Set<string>(); for (const i of [...L.inst, ...L.plants]) if (!tem.has(PREFABS[i.n].g)) falta.add(i.n); expect([...falta], 'models of groups that are not fetched').toEqual([]);
    const rua: string[] = []; for (const i of L.inst) { const m = PREFABS[i.n]; if (m.h * i.s < 4 || m.w * m.d < 30 || /^(portico|guindaste|ponte|arcos|apot|estai)/.test(i.n)) continue; if (L.roadDist(i.x, i.z, false) < Math.min(m.w, m.d) * 0.3) rua.push(`${i.n} ${i.x | 0},${i.z | 0}`); } expect(rua, 'in the road').toEqual([]); expect(existsSync(new URL(`../public/assets/postais/${id}.webp`, import.meta.url)), 'postcard').toBe(true);
    // a car that keeps to its lane meets nothing that stands still, except the barrels where the way out is closed
    const bate: string[] = []; for (const l of g.net.lanes) { if (l.edge < 0) continue; for (let s = 1; s + 2 < l.len; s += 2) { const a = g.net.laneAt(l.id, s), b = g.net.laneAt(l.id, s + 2), q = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; for (const h of [0.7, 1.5]) if (g.phys.ray(a[0], a[1] + h, a[2], (b[0] - a[0]) / q, (b[1] - a[1]) / q, (b[2] - a[2]) / q, q)) { if (![...L.inst].some((i) => i.n === 'barril' && Math.hypot(i.x - a[0], i.z - a[2]) < 16)) bate.push(`${g.net.edges[l.edge].name} ${a[0] | 0},${a[2] | 0}`); break; } } } expect([...new Set(bate)], 'in a lane').toEqual([]);
    for (const e of g.net.edges) for (let k = 0; k + 1 < e.p.length; k++) { const s = e.s[k + 1] - e.s[k]; if (s > 2 && !e.bridge) expect(Math.abs(e.y[k + 1] - e.y[k]) / s, `${e.name} ${e.p[k].map(Math.round)}`).toBeLessThan(0.26); }
    // carriages, boats, cable cars, dancers: what moves is drawn from a pool of its own, and a model that is not there is simply not seen
    for (const n of [...[CIDADE.trem, ...(CIDADE.trens ?? [])].flatMap((q) => q?.carros ?? []), ...(CIDADE.bichos ?? []).flatMap((q) => q.quem ?? []), ...(CIDADE.mangas ? [CIDADE.mangas[1]] : []), ...(L.cabo?.modelo ? [L.cabo.modelo] : [])]) if (n) { expect(PREFABS[n], n).toBeTruthy(); g.props.alloc(n); } expect([...g.props.faltou], 'moving models that would not be drawn').toEqual([]);
  }, 120000);
  it('shows itself on the title screen: no wall stands right in front of the camera', async () => {
    const g = await chega(id), V = CIDADE.vistas ?? []; expect(V.length).toBeGreaterThan(2); V.forEach((v, n) => { for (const t of [0, 0.5, 1]) { const m = (a: readonly number[], b: readonly number[]) => a.map((q, i) => q + (b[i] - q) * t), p = m(v.de, v.de2), q = m(v.para, v.para2), l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); expect(p[1], `view ${n}`).toBeGreaterThan(g.ter.y(p[0], p[2]) + 0.8); expect(g.phys.ray(p[0], p[1], p[2], (q[0] - p[0]) / l, (q[1] - p[1]) / l, (q[2] - p[2]) / l, 9), `view ${n} at ${t}`).toBeNull(); } });
  }, 60000);
  it('has shops, sights and services on firm ground', async () => {
    const g = await chega(id), S = g.lay.spots; for (const k of ['hospital', 'delegacia', 'oficina', 'posto0', 'roupa1', 'armas', 'zefa', 'estrada', 'rodoviaria']) expect(S[k], k).toBeTruthy(); expect(postaisDe().length).toBeGreaterThanOrEqual(5); for (const q of postaisDe()) expect(S[q.k], q.k).toBeTruthy(); for (const p of g.dir!.places) { const y = g.phys.floor(p.x, p.z, p.y + 1.8); expect(Math.abs(y - p.y), `${p.kind} ${p.x | 0},${p.z | 0}`).toBeLessThan(0.75); }
    checkMarina(g);
    // at least one of its largest buildings can be entered
    expect(g.lay.inst.some((i) => i.n in PREDIOS)).toBe(true); const P = g.player, d = g.dir!, saldo = P.money; for (const q of postaisDe()) { P.warp(S[q.k].x, g.phys.floor(S[q.k].x, S[q.k].z, S[q.k].y + 1.8) + 0.05, S[q.k].z, 0); run(g, 0.4); expect(P.me.down, q.k).toBe(false); carimba(g, d, q.k); run(g, 2); } expect(d.save.postais.length).toBe(postaisDe().length); expect(loadGame()!.money).toBe(saldo + 400); run(g, 6); expect(P.money).toBe(saldo + 400);
  }, 120000);
  it('lives: people in the streets, cars that drive, nobody falls through', async () => {
    const g = await chega(id), c = g.lay.spots.chegada ?? g.lay.spots.zefa; g.player.warp(c.x, g.phys.floor(c.x, c.z, c.y + 1.8) + 0.05, c.z, 0); run(g, 25); expect(g.people.length).toBeGreaterThan(14); expect(g.autos.filter((a) => a.role === 'transito').length).toBeGreaterThan(3); for (const p of g.people) if (!p.auto && !p.down) expect(p.p.y, p.id).toBeGreaterThan(g.ter.y(p.p.x, p.p.z) - 3); expect(g.player.me.hp).toBeGreaterThan(90); expect(g.dir!.offers).toEqual([]); g.env.setTime(22); run(g, 6); g.env.set('temporal', true); run(g, 6); expect([...g.props.faltou], 'moving models that would not be drawn').toEqual([]);
  }, 120000);
  it('can be reached in every way, and left again', async () => {
    const D = destino(id); for (const m of D.modos) { const g = await chega(id, m), P = g.player; run(g, 1.5); expect(P.me.down, m).toBe(false); expect(g.dir!.save.chega).toBe(''); expect(Math.abs(g.phys.floor(P.x, P.z, P.y + 1.2) - P.y), m).toBeLessThan(0.4); const perto = g.dir!.places.some((p) => p.kind === 'viagem' && Math.hypot(p.x - P.x, p.z - P.z) < p.r + 2) || m === 'navio'; expect(perto, `${m}: way out nearby`).toBe(true); }
    const g = await chega(id, 'onibus'), r = rotas('onibus'); expect(r.length).toBeGreaterThan(0); const m0 = g.player.money, t = trajeto(D, r[0], 'onibus'); expect(parte(g, r[0].id, 'onibus')).toBe(true); expect(g.player.money).toBe(m0 - t.preco); passageiro(g); expect(loadGame()!.mundo!.bilhete!.para).toBe(r[0].id);
  }, 200000);
});

/** Walks in a straight line over the ground. */
function anda(g: Game, x: number, z: number, secs = 12): boolean { const P = g.player; P.control = false; P.script = { x, z, speed: 2.6 }; const ok = run(g, secs, () => !P.script); P.control = true; P.script = null; return ok; }

describe.skipIf(!minha('saogaroa'))('São Garoa', () => {
  it('lets one climb to the paintings of the museum and walk among them', async () => {
    const g = await chega('saogaroa'), i = g.lay.inst.find((q) => q.n === 'museu_v')!, P = g.player, L = (a: number, b: number) => g.lay.local(i, a, b), em = (a: number, b: number, t = 12) => { const q = L(a, b); return anda(g, q[0], q[1], t); }, q = L(-11, 1.3); P.warp(q[0], g.phys.floor(q[0], q[1], i.y + 2) + 0.05, q[1], 0); run(g, 0.4); const y0 = P.y;
    expect(em(-21.3, 1.3)).toBe(true); expect(P.y - y0).toBeGreaterThan(3.9); expect(em(-21.3, -1.3)).toBe(true); expect(em(-11, -1.3)).toBe(true); expect(P.y - i.y).toBeCloseTo(8.7, 0); expect(em(-9.6, 11.8)).toBe(true); expect(em(24, 11.8, 20)).toBe(true); expect(P.y - i.y).toBeCloseTo(8.7, 0); expect(em(24, 20)).toBe(false); /* the glass holds */ expect(P.y - i.y).toBeGreaterThan(8);
  }, 120000);
  it('has a park of asphalt above the avenue, with a ramp at each end', async () => {
    const g = await chega('saogaroa'), v = g.lay.elevados[0], P = g.player, n = v.p.length; for (const [a, b] of [[1, 20], [n - 2, n - 21]]) { P.warp(v.p[a][0], v.y[a] + 0.1, v.p[a][1], 0); run(g, 0.3); expect(anda(g, v.p[b][0], v.p[b][1], 60)).toBe(true); expect(Math.abs(P.y - v.y[b])).toBeLessThan(0.3); expect(P.y - v.g[b]).toBeGreaterThan(5); }
    // whoever drives below has room, and no pillar stands in a crossing
    for (const i of v.pilar) { expect(v.y[i] - 0.95 - v.g[i]).toBeGreaterThan(4); for (const q of g.net.nodes) expect(Math.hypot(q.x - v.p[i][0], q.z - v.p[i][1])).toBeGreaterThan(10); }
  }, 120000);
  it('serves lunch upstairs in the market, and its state has a stall', async () => {
    const g = await chega('saogaroa'), d = g.dir!, S = g.lay.spots, P = g.player, m = S.mortadela, q = d.places.find((p) => p.kind === 'bar' && Math.hypot(p.x - m.x, p.z - m.z) < 1)!; expect(q).toBeTruthy(); P.warp(m.x, m.y + 0.1, m.z, 0); run(g, 0.5); expect(Math.abs(P.y - m.y)).toBeLessThan(0.3); let loja: { items: () => { name: unknown; price: number; buy: () => void }[] } | null = null; g.hud = { open: (_k: string, s: never) => { loja = s; }, toast() {}, fade() {} } as never; q.use(); expect(loja).toBeTruthy(); P.me.hp = 20; loja!.items()[0].buy(); expect(P.me.hp).toBe(P.me.max); g.hud = null;
    expect(g.lay.sabores.length).toBe(3); expect(d.places.filter((p) => p.sabor !== undefined).length).toBe(3);
  }, 60000);
});

describe.skipIf(!minha('santaladeira'))('Santa Ladeira', () => {
  it('has a lift between its two towns, and a bridge from the tower to the terrace', async () => {
    const g = await chega('santaladeira'), S = g.lay.spots, P = g.player, d = g.dir!, i = g.lay.inst.find((q) => q.n === 'elevador_l')!, perto = (k: string) => d.places.find((p) => p.kind === 'mirante' && Math.hypot(p.x - S[k].x, p.z - S[k].z) < 1 && Math.abs(p.y - S[k].y) < 1)!;
    P.warp(0, g.phys.floor(0, 462, 6.5) + 0.05, 462, Math.PI); run(g, 0.3); expect(anda(g, S.elevador.x, S.elevador.z, 14), 'from the street into the hall').toBe(true); const m = P.money; perto('elevador').use(); run(g, 3); expect(P.money).toBe(m - 1); expect(P.y).toBeGreaterThan(61); expect(P.y - i.y).toBeCloseTo(57.6, 0);
    expect(anda(g, 0, 392, 40), 'over the bridge').toBe(true); expect(Math.abs(P.y - 62.1)).toBeLessThan(0.5); expect(anda(g, -30, 385, 20), 'along the terrace').toBe(true); expect(anda(g, -30, 356, 20), 'and into the old town').toBe(true); expect(Math.abs(P.y - g.lay.ground(-30, 356))).toBeLessThan(0.4);
    P.warp(S.elevadorTopo.x, S.elevadorTopo.y + 0.05, S.elevadorTopo.z, 0); run(g, 0.4); perto('elevadorTopo').use(); run(g, 3); expect(P.y).toBeLessThan(6); expect(P.me.hp).toBe(P.me.max);
  }, 120000);
  it('opens the golden church and the round fort in the sea', async () => {
    const g = await chega('santaladeira'), P = g.player, ig = g.lay.inst.find((q) => q.n === 'igr_o')!, m = PREFABS.igr_o, L = (i: typeof ig, a: number, b: number, t = 16) => { const q = g.lay.local(i, a, b); return anda(g, q[0], q[1], t); }, q = g.lay.local(ig, 0, m.d / 2 + 6); P.warp(q[0], g.phys.floor(q[0], q[1], ig.y + 3) + 0.05, q[1], 0); run(g, 0.3);
    expect(L(ig, 0, m.d / 2 - 5), 'through the door').toBe(true); expect(L(ig, 0, -4, 20), 'up the nave').toBe(true); expect(P.y).toBeGreaterThan(ig.y + 0.2); expect(g.phys.ray(P.x, P.y + 1.5, P.z, 0, 1, 0, 40), 'a roof above').not.toBeNull();
    const f = g.lay.inst.find((k) => k.n === 'forte_r')!; P.warp(260, g.phys.floor(260, 790, 3) + 0.05, 790, 0); run(g, 0.3); expect(anda(g, 260, 806, 16), 'off the pier').toBe(true); expect(L(f, 0, 25, 20), 'through the gate').toBe(true); expect(L(f, 5.4, 26.5, 10)).toBe(true); expect(L(f, 17.6, 20.1, 16), 'up the stair').toBe(true); expect(P.y - f.y).toBeGreaterThan(8.6); expect(g.phys.ray(P.x, P.y + 1.1, P.z, 0, 0, 0.0001, 1) ?? null).toBeNull();
  }, 120000);
  it('serves its stew in the market, sells from four stalls and plays from the carnival lorry', async () => {
    const g = await chega('santaladeira'), d = g.dir!, m = g.lay.spots.moqueca, P = g.player, q = d.places.find((p) => p.kind === 'bar' && Math.hypot(p.x - m.x, p.z - m.z) < 1)!; expect(q).toBeTruthy(); P.warp(m.x, m.y + 0.1, m.z, 0); run(g, 0.5); expect(Math.abs(P.y - m.y)).toBeLessThan(0.3); let loja: { items: () => { buy: () => void }[] } | null = null; g.hud = { open: (_k: string, s: never) => { loja = s; }, toast() {}, fade() {} } as never; q.use(); P.me.hp = 20; loja!.items()[0].buy(); expect(P.me.hp).toBe(P.me.max); g.hud = null;
    expect(d.places.filter((p) => p.sabor !== undefined).length).toBe(4); for (const k of [CIDADE.palco!, ...(CIDADE.palcos ?? [])]) expect(g.lay.spots[k.em]).toBeTruthy(); for (const f of [CIDADE.palco!, ...(CIDADE.palcos ?? [])].flatMap((k) => k.faixas)) expect(existsSync(new URL(`../public/audio/${f}.mp3`, import.meta.url)), f).toBe(true);
  }, 60000);
});

describe.skipIf(!minha('barradoboto'))('Barra do Boto', () => {
  it('lets one walk from the square into the opera house, down to the stage, and through the iron market', async () => {
    const g = await chega('barradoboto'), P = g.player, te = g.lay.inst.find((q) => q.n === 'teatro_o')!, me = g.lay.inst.find((q) => q.n === 'mercado_fe')!, L = (i: typeof te, a: number, b: number, t = 20) => { const q = g.lay.local(i, a, b); return anda(g, q[0], q[1], t); }, em = (i: typeof te, a: number, b: number) => { const q = g.lay.local(i, a, b); P.warp(q[0], g.phys.floor(q[0], q[1], i.y + 4) + 0.05, q[1], 0); run(g, 0.3); };
    em(te, 0, 39.5); expect(L(te, 0, 31), 'up the steps').toBe(true); expect(P.y - te.y).toBeCloseTo(1.9, 0); expect(L(te, 0, 20), 'into the foyer').toBe(true); expect(L(te, 0, 9), 'into the hall').toBe(true); expect(L(te, 0, -5.4), 'down the aisle').toBe(true); expect(P.y - te.y).toBeCloseTo(1.9, 0); expect(g.phys.ray(P.x, P.y + 1.6, P.z, 0, 1, 0, 40), 'a roof above').not.toBeNull();
    em(me, 3, 29); expect(L(me, 3, 4, 24), 'into the market').toBe(true); expect(L(me, 3, -29, 30), 'and out at the other end').toBe(true);
  }, 120000);
  it('has boats one can walk aboard, a boat trip to the meeting of the waters, and a table on the river', async () => {
    const g = await chega('barradoboto'), P = g.player, d = g.dir!, S = g.lay.spots, b = g.lay.inst.find((q) => q.n === 'recreio')!, L = (a: number, c: number, t = 12) => { const q = g.lay.local(b, a, c); return anda(g, q[0], q[1], t); }; P.warp(152, 1.05, 670, 0); run(g, 0.3); expect(L(1.2, 4.2), 'over the gangway').toBe(true); expect(P.y).toBeLessThan(1.05); expect(L(0.4, -5.2)).toBe(true); expect(L(2, -5.2)).toBe(true); expect(L(2, -0.2), 'up the stair').toBe(true); expect(P.y).toBeGreaterThan(3.2); expect(L(0, 1.5)).toBe(true);
    const lugar = (k: string, tipo: string) => d.places.find((p) => p.kind === tipo && Math.hypot(p.x - S[k].x, p.z - S[k].z) < 1.5 && Math.abs(p.y - S[k].y) < 1.5)!; P.warp(S.canoeiro.x, S.canoeiro.y + 0.05, S.canoeiro.z, 0); run(g, 0.4); lugar('canoeiro', 'mirante').use(); run(g, 3); expect(Math.hypot(P.x - S.encontro.x, P.z - S.encontro.z)).toBeLessThan(2.5); expect(P.walker.mode).toBe('chao'); expect(P.y).toBeGreaterThan(0.6); lugar('encontro', 'mirante').use(); run(g, 3); expect(Math.hypot(P.x - S.canoeiro.x, P.z - S.canoeiro.z)).toBeLessThan(2.5);
    P.warp(456, g.phys.floor(456, 603, 8) + 0.05, 603, 0); run(g, 0.3); expect(anda(g, 456, 690, 60), 'along the floating town').toBe(true); expect(anda(g, S.naiara.x, S.naiara.z, 20), 'to the table').toBe(true); expect(P.y).toBeLessThan(1); const q = lugar('naiara', 'bar'); let loja: { items: () => { buy: () => void }[] } | null = null; g.hud = { open: (_k: string, s: never) => { loja = s; }, toast() {}, fade() {} } as never; q.use(); P.me.hp = 20; loja!.items()[0].buy(); expect(P.me.hp).toBe(P.me.max); g.hud = null; expect(d.places.filter((p) => p.sabor !== undefined).length).toBe(6);
  }, 200000);
  it('has a tower that can be climbed on foot, all fourteen flights, and dolphins that leap', async () => {
    const g = await chega('barradoboto'), P = g.player, t = g.lay.inst.find((q) => q.n === 'torre_m')!, c: [number, number][] = [[-2.35, 2.35], [2.35, 2.35], [2.35, -2.35], [-2.35, -2.35]], em = (k: number, seg = 14) => { const q = g.lay.local(t, ...c[k % 4]); return anda(g, q[0], q[1], seg); }; const o = g.lay.local(t, -2.35, 6); P.warp(o[0], g.phys.floor(o[0], o[1], t.y + 4) + 0.05, o[1], 0); run(g, 0.3); expect(em(0), 'to the foot of the stair').toBe(true); for (let k = 1; k <= 14; k++) { expect(em(k), `flight ${k}`).toBe(true); expect(P.y - t.y, `flight ${k}`).toBeCloseTo(k * 2, 0); } expect(P.me.hp).toBe(P.me.max);
    const S = g.lay.spots, B = g.bichos!; expect(B.botos.length).toBeGreaterThan(6); P.warp(S.barco.x, S.barco.y + 0.05, S.barco.z, 0); let salto = 0; const y: number[] = []; g.props.put = ((_i: number, m: { elements: number[] }) => { y.push(m.elements[13]); }) as never; g.props.alloc = (() => 1) as never; run(g, 40, () => { salto = Math.max(salto, ...y); y.length = 0; return false; }); expect(salto).toBeGreaterThan(0.6); for (const q of B.botos) expect(g.sea.isWater(q.x, q.z), `${q.x | 0}, ${q.z | 0}`).toBe(true);
  }, 200000);
});

describe.skipIf(!minha('ouroalto'))('travelling', () => {
  it('shows the speed button as soon as the ticket counter closes', async () => {
    const g=await chega('ouroalto','onibus'), d=g.dir!;
    // Interact as a player, so the previous prompt is actually cleared.
    g.input.tap('interagir',true);
    g.update(1/30);
    g.input.tap('interagir',false);
    expect(d.near?.name[0]).toBe('Pegar o ônibus');
    expect(parte(g,'saotelmo','onibus')).toBe(true);
    const prompt=vi.fn();
    g.hud={prompt} as unknown as NonNullable<Game['hud']>;
    d.update(1/30);
    expect(prompt).toHaveBeenCalledWith(['Ritmo','Speed','Ritmo']);
    g.hud=null;
    g.input.tap('interagir',true);
    g.update(1/30);
    g.input.tap('interagir',false);
    expect(g.mundo.bilhete?.ritmo).toBe(5);
  });
  it('takes the car along on the road and brings it into the garage list', async () => {
    const g = await chega('ouroalto'), S = g.lay.spots.estrada, d = g.dir!; d.save.garage.push({ id: 'hum', c1: 0xa8291f, c2: 0x1c1c1e, kit: '', box: false }); const a = g.auto('hum', S.x, S.y + 0.2, S.z, S.r, { c1: 0xa8291f, c2: 0x1c1c1e, tag: 'meu' }); d.owned.set(0, a); g.garage.add(a); g.player.sitIn(a, 0); a.v.hp = 640; run(g, 0.5); expect(parte(g, 'saotelmo', 'estrada')).toBe(true); expect(g.player.auto).toBe(a);expect(g.mundo.bilhete).toBeUndefined();
    expect(d.way?.viagem?.id).toBe('saotelmo');d.store();
    const s=loadGame()!;
    expect(s.mundo?.veiculo).toMatchObject({id:'hum',dono:0});
    const h=await newGame({},60,'ouroalto'),z=h.lay.spots.zefa;
    h.spawnPlayer('teo',z.x,z.y,z.z,z.r);h.dir=new Director(h);h.dir.load(s);run(h,.3);
    expect(h.player.auto?.id).toBe('hum');expect(Math.round(h.player.auto!.v.hp/40)).toBe(16);
    expect(h.dir.owned.get(0)).toBe(h.player.auto);
    const porta=naCidade('ouroalto',acesso('ouroalto')[0]);
    expect(h.lay.spots.estrada).toMatchObject(porta);
    // Already on the ramp, the guide targets the lane ahead, not our own bumper.
    const frente=naCidade('ouroalto',acesso('ouroalto')[8]);
    const alvo=h.dir.way!;
    expect(Math.hypot(alvo.x-frente.x,alvo.z-frente.z)).toBeLessThan(3);
    expect(alvo.viagem?.id).toBe('saotelmo');
  }, 120000);
  it('is refused during a mission, with the police behind, and without money', async () => { const g = await chega('ouroalto'); g.player.money = 1; expect(parte(g, 'saotelmo', 'aviao')).toBe(false); g.player.money = 9999; g.police!.level = 2; expect(parte(g, 'saotelmo', 'aviao')).toBe(false); }, 60000);
  it('rides the steam train from the station to the mine and back out', async () => {
    const g = await chega('ouroalto'), S = g.lay.spots, P = g.player, t = g.trem!; g.dir!.couple('teo'); P.warp(S.trem.x, S.trem.y + 0.05, S.trem.z, 0); run(g, 2); const o = t.offer(); expect(o?.name).toBeTruthy(); const m = P.money; o!.use(); run(g, 1.2); expect(t.vou).toBeTruthy(); expect(P.money).toBeLessThan(m); expect(run(g, 260, () => t.fase === 'parado' && t.parada === 1)).toBe(true); expect(P.me.hp).toBeGreaterThan(95); expect(Math.hypot(P.x - S.mina.x, P.z - S.mina.z)).toBeLessThan(75); t.offer()!.use(); run(g, 1.5); expect(t.vou).toBe(null); expect(Math.hypot(P.x - S.mina.x, P.z - S.mina.z)).toBeLessThan(4); expect(P.walker.mode).toBe('chao'); expect(P.locked).toBe(false); expect(Math.hypot(g.par!.p.p.x - P.x, g.par!.p.p.z - P.z)).toBeLessThan(6);
  }, 200000);
});
