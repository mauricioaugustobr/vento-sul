// Plays missions without a screen: goes straight to every marker, gets into vehicles, wins fights and races.
import type { Auto } from '../src/actors/auto.ts';
import { Driver } from '../src/actors/driver.ts';
import type { Game } from '../src/game/game.ts';
import { Director } from '../src/game/director.ts';
import type { Heli, Plane } from '../src/physics/air.ts';
import type { Def, Mark, Run } from '../src/story/run.ts';

export interface Report { id: string; ok: boolean; stage: number; stages: number; t: number; why: string; log: string[]; text: string | null }
export interface BotOpts { /** lets the scenes run to the end instead of skipping them */ films?: boolean; /** fails every stage once to test the checkpoints */ retry?: boolean; /** seconds of game time allowed per stage */ limit?: number; /** drives the streets with the real physics instead of jumping */ drive?: boolean; stage?: number; until?: number; onFrame?: (g: Game, r: Run) => void }

const nearest = (g: Game, m: Mark): Auto | null => { const p = m.at(); let b: Auto | null = null, d = 1e9; for (const a of g.autos) { const e = Math.hypot(a.v.b.p.x - p.x, a.v.b.p.y - p.y, a.v.b.p.z - p.z); if (e < d && !a.gone) { d = e; b = a; } } return d < 3 ? b : null; };
/** Moves the player, or the vehicle they drive, to a point. */
export function jump(g: Game, x: number, y: number, z: number, yaw = 0, air = false) {
  const P = g.player, a = P.auto; if (!a) { P.warp(x, g.phys.floor(x, z, y + 1.6) + 0.03, z, yaw); return; } const v = a.v; if (!air) for (const k of [0, -6, 6, -9, 9]) { const q = [x + Math.sin(yaw) * k, z + Math.cos(yaw) * k]; if (![...g.autos].some((b) => b !== a && Math.hypot(b.v.b.p.x - q[0], b.v.b.p.z - q[1]) < 5.6 && Math.abs(b.v.b.p.y - y) < 4)) { [x, z] = q; break; } } // never inside another car
  if (a.kind === 'barco') v.place(x, 0.25, z, yaw); else if (air && a.kind === 'aviao') (v as Plane).launch(x, y, z, yaw, 45); else if (air) { v.place(x, y, z, yaw); (v as Heli).rotor = 1; } else v.place(x, g.phys.floor(x, z, y + 2.2) + (a.kind === 'heli' || a.kind === 'aviao' ? 0.9 : 0.35), z, yaw);
}
export function play(g: Game, def: Def, o: BotOpts = {}): Report {
  const dir = (g.dir as Director | null) ?? new Director(g); g.dir = dir; const log: string[] = [], out = (ok: boolean, why = ''): Report => ({ id: def.id, ok, stage: r?.stage ?? -1, stages: def.stages.length, t: r?.t ?? 0, why, log, text: r?.text ?? null });
  dir.start(def, false, o.stage ?? 0); let r = dir.run!; if (!r) return out(false, 'did not start'); r.auto = true; let stage = -2, st = 0, tried = false, filmT = 0, hold = 0, last: Mark | null = null, hit = 0, still = 0, low = 999, best = 99, D: Driver | null = null, dx = 0, dz = 0; const dt = 1 / 30, limit = o.limit ?? 45;
  for (let t = 0; t < 1500; t += dt) {
    try { g.update(dt); } catch (e) { return out(false, `stage ${r.stage}: ${(e as Error).stack?.split('\n').slice(0, 4).join(' | ')}`); }
    o.onFrame?.(g, r); if (!dir.run) return out(true); if (o.until !== undefined && r.stage >= o.until) return out(true); if (r.stage !== stage) { if (stage >= -1) log.push(`${def.id}.${stage} ${st.toFixed(1)}s${low < 999 ? ` (sobraram ${low.toFixed(0)}s)` : ''}${best < 99 ? ` (${best}º)` : ''}`); low = 999; best = 99; if (D) { if (g.player.auto?.brain === D) g.player.auto.brain = null; D = null; g.player.control = true; } stage = r.stage; st = 0; tried = !o.retry; last = null; hold = 0; } st += dt;
    if (dir.ending) { const why = r.failed?.[0] ?? '?'; if (tried) return out(false, `stage ${r.stage} failed: ${why}`); tried = true; dir.retry(); r = dir.run!; r.auto = true; last = null; hold = 0; continue; }
    if (st > limit) return out(false, `stage ${r.stage} stuck at "${r.text}" marks=${r.marks.map((m) => m.kind).join(',')} pos=${g.player.x.toFixed(0)},${g.player.y.toFixed(0)},${g.player.z.toFixed(0)} auto=${g.player.auto?.id ?? '-'}`);
    if (r.film) { filmT += dt; if (!o.films && filmT > 0.5) { filmT = 0; (r as unknown as { skip(): void }).skip(); } continue; } filmT = 0; if (!tried && st > 1.2 && r.stage === stage) { r.fail(['teste', 'test', 'prueba']); continue; }
    if (r.clock) low = Math.min(low, r.clock.left); if (r.board) best = r.board.pos;
    const P = g.player; P.me.hp = Math.max(P.me.hp, 80); if (P.me.dead) P.revive(P.x, P.y, P.z, 0); if (P.auto && r.t % 2 < dt && P.auto.v.hp < 700) P.auto.v.hp = 900;
    if ((hit -= dt) < 0) { hit = 0.35; const f = r.foes.find((q) => !q.p.dead && !q.p.gone && q.mind !== 'posto' && !q.p.auto) ?? (r.marks.some((m) => m.kind === 'inimigo') ? r.foes.find((q) => !q.p.dead && !q.p.gone && !q.p.auto) : undefined); f?.p.hurt(70, P.me, 'tiro', 0, 1); for (const a of g.autos) if (a !== P.auto && a.driver?.tag === 'inimigo' && !a.v.dead && Math.hypot(a.v.b.p.x - P.x, a.v.b.p.z - P.z) < 45) a.v.damage(160); }
    if (g.police?.level) { if (st > 3) g.police.clear(); } if (o.drive && P.auto && ['carro', 'moto'].includes(P.auto.kind) && !P.locked) {
      const m = r.marks.find((q) => q.kind === 'carro') ?? r.marks.find((q) => q.kind !== 'inimigo' && !q.next) ?? r.marks.find((q) => q.kind === 'inimigo'), p = m?.at(), d = p ? Math.hypot(p.x - P.x, p.z - P.z) : 0, a = P.auto, race = !!r.board && !!r.board.gates;
      if (p && m && m.kind !== 'carro' && (d > 26 || race)) { P.control = false; if (!D || D.a !== a) { D = new Driver(g, a, g.traffic!.J, 'corrida'); dx = 1e9; } a.brain = D; const via = race ? ([...r.cars.values()].map((c) => c.brain).find((b) => b instanceof Driver && b.via.length) as Driver | undefined)?.via : null; if (via) { if (!D.via.length) { D.course([...via]); D.pace = 3.4; D.lat = 7; } D.top = 31; D.gate = r.board!.gate; } else if (Math.hypot(dx - p.x, dz - p.z) > 12) { dx = p.x; dz = p.z; D.goTo(p.x, p.z, null, m.kind === 'inimigo' ? 'perseguir' : 'corrida'); if (m.kind === 'inimigo') D.prey = null; D.top = 27; D.pace = 2.2; D.lat = 6; } if (m.kind === 'inimigo') { const e = nearest(g, m); if (e && d < 20) e.v.damage(6); } continue; }
      if (D) { a.brain = null; D = null; P.control = true; a.v.ctl.gas = a.v.ctl.rev = a.v.ctl.steer = 0; }
    } else if (D) { D = null; P.control = true; }
    if (!P.control || P.locked) continue; if ((hold -= dt) > 0) continue;
    const m = r.marks.find((q) => q.kind === 'carro') ?? r.marks.find((q) => q.kind !== 'inimigo' && !q.next) ?? null; if (!m) { last = null; const e = P.auto && r.marks.find((q) => q.kind === 'inimigo'), a = e && nearest(g, e); if (a && a !== P.auto) { const b = a.v.b, y = b.yaw(); P.auto!.v.place(b.p.x - Math.sin(y) * 9, b.p.y + 0.4, b.p.z - Math.cos(y) * 9, y); P.auto!.v.b.b.setLinvel(b.b.linvel(), true); a.v.damage(90); hold = 0.5; continue; } if (/^(Salt|Bail)/.test(r.text ?? '') && P.y > 40) { if (P.auto) P.leave(true); P.warp(P.x + 30, Math.max(30, P.y - 40), P.z, 0); hold = 1.5; } continue; } if (m.kind === 'carro') { const a = nearest(g, m); if (a && P.auto !== a) { if (P.auto) P.leave(true); P.sitIn(a, 0); hold = 0.8; } continue; } const p = m.at(), d = Math.hypot(p.x - P.x, p.y - P.y, p.z - P.z), gate = m.kind === 'corrida' || m.kind === 'anel';
    if (P.auto?.kind === 'aviao' && m.kind === 'foto') { const w = st * 0.45; jump(g, p.x + Math.sin(w) * m.r * 0.5, p.y, p.z + Math.cos(w) * m.r * 0.5, w + Math.PI / 2, true); hold = 0.8; last = m; continue; }
    if (m.aqui) continue; /* seen from where one stands */ if (m !== last) still = st; if (P.auto && !gate && m.kind !== 'ajuda' && st - still > 3.5) { P.leave(true); jump(g, p.x, p.y, p.z, 0); still = st; last = m; hold = 0.6; continue; }
    if (m === last && d < Math.max(1.5, m.r * 0.7)) { if (P.auto && !gate) { P.auto.v.b.b.setLinvel({ x: 0, y: 0, z: 0 }, true); if (P.auto.kind === 'heli') P.auto.v.engineOn = P.auto.v.b.p.y - g.phys.floor(P.auto.v.b.p.x, P.auto.v.b.p.z, P.auto.v.b.p.y) > 1.2 ? false : P.auto.v.engineOn; } continue; }
    last = m; hold = gate ? 0.35 : 0.9; const yaw = m.yaw ?? P.me.yaw; jump(g, p.x, p.y, p.z, yaw, gate && (P.auto?.kind === 'aviao' || P.auto?.kind === 'heli'));
  } return out(false, 'ran out of time');
}
