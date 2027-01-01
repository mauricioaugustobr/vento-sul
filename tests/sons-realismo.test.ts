import { describe, expect, it } from 'vitest';
import { doppler, Rodagem, Tracao, velocidadeDoAr } from '../src/audio/conducao.ts';
import { make } from '../src/audio/make.ts';
import { seed } from '../src/audio/dsp.ts';
import { giros, MOTORES } from '../src/audio/motores.ts';
import { ronco, TAXA_RONCO } from '../src/audio/ronco.ts';
import { Paisagem } from '../src/audio/paisagem.ts';
import type { Game } from '../src/game/game.ts';
import type { Wheel } from '../src/physics/wheel.ts';
import { SAO_TELMO } from '../src/world/map.ts';

describe('controle acústico dos veículos', () => {
  it('distingue os V8 pela ordem dos pulsos em alta sem perder o giro do motor', () => {
    const nivel = (id: string) => {
      const m = MOTORES[id], rpm = giros(m)[2];
      seed(141);
      const x = ronco(m, rpm);
      const ciclos = Math.round(x.length * rpm / (120 * TAXA_RONCO));
      // Cada janela contém ciclos completos de 720°. Comparamos a pressão
      // na ordem de ignição e nas duas ordens geradas pelos coletores.
      function ordem(k: number) {
        let a = 0, b = 0;
        for (let i = 0; i < x.length; i++) {
          const fase = 2 * Math.PI * k * ciclos * i / x.length;
          a += x[i] * Math.cos(fase); b += x[i] * Math.sin(fase);
        }
        return 2 * Math.hypot(a, b) / x.length;
      }
      return { terceira: ordem(3), quarta: ordem(4), ignicao: ordem(8) };
    };
    const corisco = nivel('sp21'), ferro = nivel('sp08');
    expect(corisco.quarta).toBeGreaterThan(corisco.terceira * 2);
    expect(ferro.terceira).toBeGreaterThan(ferro.quarta * 2);
    expect(Math.min(corisco.ignicao, ferro.ignicao)).toBeGreaterThan(.13);
  });

  it('mantém os coletores de cada esportivo sem saturação ou componente contínua nas três faixas', () => {
    for (const [id, p] of Object.entries(MOTORES)) {
      if (!p.bancadas) continue;
      for (const rpm of giros(p)) {
        seed(201);
        const x = ronco(p, rpm);
        let pico = 0, soma = 0, energia = 0;
        for (const y of x) {
          pico = Math.max(pico, Math.abs(y)); soma += y; energia += y * y;
        }
        expect(pico, id).toBeLessThan(.97);
        expect(soma / x.length, id).toBeCloseTo(0, 5);
        expect(Math.sqrt(energia / x.length), id).toBeGreaterThan(.13);
      }
    }
  });

  it.each([20, 30, 60, 120])('reage ao pedal e só bate no fim da troca a %i Hz', hz => {
    const t = new Tracao();
    const passo = (pedal: number, marcha: number, troca = false) =>
      t.atualizar(1 / hz, true, pedal, .8, 20, marcha, troca, true, false);
    for (let i = 0; i < hz; i++) passo(1, 2);
    expect(t.pressao).toBeCloseTo(1 - Math.exp(-5), 5);
    expect(t.admissao).toBeGreaterThan(.95);
    expect(t.engate + t.retencao).toBe(0);
    passo(1, 3, true);
    expect(t.engate).toBe(0);
    expect(t.alivio).toBeGreaterThan(.85);
    passo(1, 3);
    expect(t.engate).toBeGreaterThan(.9);
    passo(1, 3);
    expect(t.engate).toBe(0);
    for (let i = 0; i < hz; i++) passo(0, 3);
    expect(t.retencao).toBeGreaterThan(.99);
    expect(t.admissao + t.alivio).toBeLessThan(.001);
  });

  it('não inventa engate, retenção ou fluxo de admissão em veículo elétrico', () => {
    const t = new Tracao();
    for (const marcha of [1, 0, 1]) for (const carga of [1, 0]) {
      t.atualizar(.1, true, carga, .71, 14, marcha, false, false, true);
      expect(t.admissao + t.engate + t.retencao + t.pressao + t.alivio).toBe(0);
    }
  });

  it('diferencia superfícies, peso, rodas no ar, água, patinagem e pancadas isoladas', () => {
    const rodas = [-1, 1].map(x => ({
      touch: true, fz: 981, d: { load: 100, x }, surf: 'asfalto', flat: false, slip: 2, sx: 5, sy: 1,
    })) as Wheel[];
    const r = new Rodagem();
    const passo = (wet = 0, depth = 0) => r.atualizar(.1, rodas, 28, wet, depth);
    passo();
    expect(r.piso).toBeGreaterThan(.75);
    expect(r.solto + r.spray + r.impacto).toBe(0);
    const skid = r.deslize;
    passo(1);
    expect(r.spray).toBeGreaterThan(.9);
    expect(r.deslize).toBeLessThan(skid);
    rodas[0].surf = 'terra';
    passo();
    expect(r.solto).toBeCloseTo(.5);
    expect(r.lado).toBeLessThan(0);
    rodas[1].surf = 'areia';
    passo(1);
    expect(r.spray).toBe(0);
    passo(0, .2);
    expect(r.spray).toBeGreaterThan(.9);
    expect(r.solto).toBe(0);
    rodas[0].fz = 0;
    rodas[1].touch = false;
    passo(1, .2);
    expect(r.piso + r.solto + r.spray).toBe(0);
    rodas[0].fz = 981 * 6;
    passo();
    expect(r.impacto).toBe(1);
    passo();
    expect(r.impacto).toBe(0);
  });

  it('ouve o ar relativo e limita os extremos do Doppler', () => {
    const v = { x: 12, y: 0, z: 0 };
    expect(velocidadeDoAr(v, { x: -8, z: 0 })).toBe(20);
    expect(velocidadeDoAr(v, { x: 8, z: 0 })).toBe(4);
    expect(doppler(0)).toBe(1);
    expect(doppler(-26)).toBeGreaterThan(1);
    expect(doppler(26)).toBeLessThan(1);
    expect(doppler(-500)).toBe(doppler(-90));
  });
});

describe('ambiência', () => {
  const ouvinte = { x: 0, y: 2, z: 0, rx: 1, rz: 0 };
  function lugar(tipo: number, cobertura = false, alturaOnda = 0) {
    return {
      ter: { shore: (x: number) => 6 - x, y: () => 1, kindAt: () => tipo },
      lay: { blockAt: () => null, roadDist: () => 67 },
      phys: { ray: () => cobertura ? {} : null },
      sea: { height: () => alturaOnda },
    } as unknown as Game;
  }
  it('localiza água e cachoeira ao virar, ignora vapor e diferencia mar, mangue e mapa seco', () => {
    const s = new Paisagem(), costa = {
      ...SAO_TELMO, nevoa: [
        { x: -18, y: 2, z: 0, r: 9, dx: 0, dz: 1, n: 5 },
        { x: 1, y: 2, z: 0, r: 2, dx: 0, dz: 1, n: 30, s: .38 },
      ],
    };
    s.amostra(lugar(0, true, .44), costa, '', ouvinte, 1);
    expect(s.mar).toBeGreaterThan(.25);
    expect(s.onda).toBe(1);
    expect(s.coberto).toBe(1);
    expect(s.queda).toBeGreaterThan(.15);
    expect(s.ladoAgua(ouvinte)).toBeGreaterThan(.45);
    expect(s.ladoQueda(ouvinte)).toBeLessThan(-.45);
    expect(s.ladoAgua({ ...ouvinte, rx: -1 })).toBeCloseTo(-s.ladoAgua(ouvinte));
    s.amostra(lugar(3), SAO_TELMO, 'Mangue Velho', ouvinte, 1);
    expect(s.mar + s.onda + s.coberto + s.queda).toBe(0);
    expect(s.brejo).toBeGreaterThan(.8);
    expect(s.margem).toBeGreaterThan(.13);
    s.amostra(lugar(5), { ...SAO_TELMO, seca: true }, '', ouvinte, 1);
    expect(s.mar + s.margem + s.brejo).toBe(0);
  });
  it('distribui chamadas com posições persistentes, pausas e habitats válidos', () => {
    const s = new Paisagem(), g = lugar(3), pontos = new Set<string>();
    let cantos = 0, sapos = 0;
    for (let i = 0; i < 600; i++) {
      const q = s.fauna(.1, g, ouvinte, .9, .76);
      if (!q) continue;
      if (q.nome === 'coaxo') { sapos++; expect(g.ter.shore(q.x, q.z)).toBeLessThanOrEqual(9); }
      else { cantos++; expect(g.ter.shore(q.x, q.z)).toBeGreaterThanOrEqual(1); }
      pontos.add([q.x, q.z].join('/'));
    }
    expect(cantos).toBeGreaterThan(8);
    expect(sapos).toBeGreaterThan(8);
    expect(pontos.size).toBeGreaterThan(1);
    expect(pontos.size).toBeLessThanOrEqual(9);
    expect(s.fauna(60, g, ouvinte, 0, 0)).toBeUndefined();
  });
});

it('mantém as texturas e efeitos em menos de 5 MiB, com continuidade, sinal útil e folga de pico', () => {
  const loops = ['admissao', 'retencao', 'spray_pneu', 'palheta', 'margem', 'submerso', 'mar', 'cidade'];
  let bytes = 0;
  for (const name of [...loops, 'engate', 'suspensao', 'canto', 'coaxo']) {
    const kind = loops.includes(name) ? 'loop' : 'sfx';
    const { out } = make({ id: 1, kind, name });
    expect(out.length, name).toBeGreaterThanOrEqual(kind === 'loop' ? 1 : 3);
    for (const x of out) {
      bytes += x.byteLength;
      let pico = 0, dc = 0, energia = 0, variacao = 0;
      for (let i = 0; i < x.length; i++) {
        pico = Math.max(pico, Math.abs(x[i]));
        dc += x[i];
        energia += x[i] ** 2;
        if (i) variacao += (x[i] - x[i - 1]) ** 2;
      }
      expect(pico, name).toBeLessThan(.89);
      expect(Math.abs(dc / x.length), name).toBeLessThan(.0006);
      expect(Math.sqrt(energia / x.length), name).toBeGreaterThan(.035);
      if (kind === 'loop') expect(Math.abs(x[0] - x[x.length - 1]), name).toBeLessThan(4 * Math.sqrt(variacao / x.length));
      else expect(x[x.length - 1] === 0, name).toBe(true);
    }
  }
  expect(bytes).toBeLessThan(5 * 1024 ** 2);
});
