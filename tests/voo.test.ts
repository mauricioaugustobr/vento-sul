// Flying with the helping hand: anybody can take off, turn, let go of everything and stay alive.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Auto } from '../src/actors/auto.ts';
import type { Game } from '../src/game/game.ts';
import type { Heli, Plane } from '../src/physics/air.ts';
import { newGame, run } from './headless.ts';

const dg = 180 / Math.PI; let g: Game; const P = () => g.player, keys = (...k: string[]) => { const I = g.input as unknown as { down: Set<string>; device: string }; I.device = 'teclado'; I.down.clear(); for (const q of k) I.down.add(q); };
const bank = (v: Plane | Heli) => Math.atan2(-v.b.l.y, v.b.u.y) * dg, clean = (a: Auto) => { keys(); P().leave(true); g.scrap(a); run(g, 0.2); };
beforeAll(async () => { g = await newGame(); g.spawnPlayer('teo', 300, 12, -900, 0); run(g, 0.5); }, 60000);

describe('helicóptero', () => {
  it('sobe logo, vai para onde se olha, para no ar e mantém a altura', () => {
    const a = g.auto('beijaflor', 300, 11.6, -870, 0, {}); run(g, 0.5); P().sitIn(a, 0); const v = a.v as Heli; let t = 0; keys('Space'); expect(run(g, 4, () => { t += 1 / 30; return v.b.p.y > 14; })).toBe(true); expect(t).toBeLessThan(3.4); run(g, 4); keys(); run(g, 3); const y = v.b.p.y; run(g, 10); expect(Math.abs(v.b.p.y - y)).toBeLessThan(2); expect(v.speedAbs).toBeLessThan(1);
    keys('KeyW'); expect(run(g, 6, () => v.speedAbs > 28)).toBe(true); keys(); t = 0; expect(run(g, 8, () => v.speedAbs < 3)).toBe(true); g.cam.yaw = v.b.yaw() + 1.2; const h = v.b.yaw(); run(g, 3, () => { g.cam.idle = 0; return false; }); expect((v.b.yaw() - h) * dg).toBeGreaterThan(50); clean(a);
  });
  it('não se joga contra um prédio', () => {
    const T = g.lay.inst.filter((i) => /^(tor|pre|hot)_/.test(i.n)).map((i) => ({ i, y: 400 - (g.phys.ray(i.x, 400, i.z, 0, -1, 0, 400)?.t ?? 400) })).sort((p, q) => q.y - p.y)[0], a = g.auto('beijaflor', T.i.x - 220, T.y * 0.5, T.i.z, Math.PI / 2, {}); P().sitIn(a, 0); const v = a.v as Heli; v.rotor = 1; v.b.b.setTranslation({ x: T.i.x - 220, y: Math.max(26, T.y * 0.5), z: T.i.z }, true); v.b.read(); g.cam.yaw = Math.PI / 2; keys('KeyW'); run(g, 14); expect(v.hp).toBeGreaterThan(900); expect(v.dead).toBe(false); clean(a);
  });
});
describe('avião', () => {
  it('decola só com o acelerador, segue reto sozinho e faz a curva sem cair', () => {
    const a = g.auto('andorinha', 100, 11.6, -870, Math.PI / 2, {}); run(g, 0.5); P().sitIn(a, 0); const v = a.v as Plane; keys('KeyW'); let nose = 0; expect(run(g, 14, () => { nose = Math.max(nose, Math.asin(v.b.f.y) * dg); return v.b.p.y > 40; })).toBe(true); expect(nose).toBeLessThan(24); run(g, 3); keys(); run(g, 4); const y = v.b.p.y; run(g, 12); expect(Math.abs(v.b.p.y - y)).toBeLessThan(8); expect(Math.abs(bank(v))).toBeLessThan(4);
    const h = v.b.yaw(), y1 = v.b.p.y; let most = 0; keys('KeyA'); run(g, 7, () => { most = Math.max(most, Math.abs(bank(v))); return false; }); expect(most).toBeGreaterThan(35); expect(most).toBeLessThan(75); expect(v.b.p.y).toBeGreaterThan(y1 - 14); expect(Math.abs(Math.atan2(Math.sin(v.b.yaw() - h), Math.cos(v.b.yaw() - h))) * dg).toBeGreaterThan(50);
    keys('Space'); const y2 = v.b.p.y; run(g, 4); expect(v.b.p.y).toBeGreaterThan(y2 + 25); keys('ControlLeft'); run(g, 16); expect(v.hp).toBeGreaterThan(900); expect(v.b.p.y - Math.max(0, g.ter.y(v.b.p.x, v.b.p.z))).toBeGreaterThan(3); clean(a);
  });
  it('sem a ajuda, quem manda é o piloto', () => { g.set.flightAssist = false; const a = g.auto('andorinha', 100, 200, -870, Math.PI / 2, {}); P().sitIn(a, 0); const v = a.v as Plane; v.launch(100, 220, -870, Math.PI / 2, 62); keys('KeyA'); let over = 0; run(g, 4, () => { over = Math.max(over, Math.abs(bank(v))); return false; }); expect(over).toBeGreaterThan(90); clean(a); g.set.flightAssist = true; });
});

it('ajusta a velocidade de rotação à densidade do ar e segura o rumo na pista molhada', () => {
  const { env } = g;
  const anterior = { tempo: g.time, hora: env.time, regiao: env.regiao, clima: env.weather, fixo: env.frozen, assist: g.set.flightAssist };
  function decolar(cidade: string, hora: number, tempo: 'limpo' | 'chuva') {
    g.time = 44.6; // mesma fase da rajada nas três corridas
    env.regiao = cidade;
    env.setTime(hora);
    env.set(tempo, true);
    const a = g.auto('andorinha', 100, 11.6, -870, Math.PI / 2, {});
    run(g, .5);
    P().sitIn(a, 0);
    const v = a.v as Plane;
    keys('KeyW');
    try {
      expect(run(g, 12, () => v.b.p.y > 11.85)).toBe(true);
      expect(Math.abs(v.b.p.z + 870)).toBeLessThan(12);
      expect(v.hp).toBeGreaterThan(950);
      return { pista: v.b.p.x - 100, ar: v.airspeed };
    } finally { clean(a); }
  }
  try {
    g.set.flightAssist = true;
    env.frozen = true;
    const frio = decolar('novaneblina', 5, 'limpo');
    const quente = decolar('cuiabrasa', 15, 'limpo');
    expect(quente.pista).toBeGreaterThan(frio.pista);
    expect(quente.ar).toBeGreaterThan(frio.ar);
    decolar('saotelmo', 17, 'chuva');
  } finally {
    g.time = anterior.tempo;
    g.set.flightAssist = anterior.assist;
    env.frozen = anterior.fixo;
    env.regiao = anterior.regiao;
    env.setTime(anterior.hora);
    env.set(anterior.clima, true);
  }
});
