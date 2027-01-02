import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Auto } from '../src/actors/auto.ts';
import type { Game } from '../src/game/game.ts';
import { standAt } from '../src/actors/embarque.ts';
import { B } from '../src/actors/rig.ts';
import { Par } from '../src/game/par.ts';
import { level, newGame, run } from './headless.ts';

let g: Game, a: Auto, x: number, y: number, z: number;
beforeAll(async () => {
  g = await newGame();
  // Keep unrelated traffic and collisions out of the timing and stride measurements.
  g.traffic!.density = g.traffic!.parking = 0;
  if (g.peds) g.peds.density = 0;
  [x, y, z] = level(g);
  g.spawnPlayer('nando', x + 3, y + 0.1, z, 0);
}, 90000);

afterEach(() => {
  g.input.clear();
  g.player.locked = false;
  g.player.warp(x + 3, y + 0.1, z, 0);
  g.par?.remove();
  g.scrap(a);
});

function park(id = 'marujo', dx = 1.65) {
  a = g.auto(id, x, y + 0.1, z, 0);
  g.player.warp(x + dx, y + 0.1, z - 0.4, 0);
  run(g, 0.6);
}

function tap() {
  g.input.tap('veiculo', true);
  g.update(1 / 30);
  g.input.tap('veiculo', false);
}

function start(out: boolean) {
  if (out) { g.player.sitIn(a); run(g, 0.3); }
  tap();
  expect(run(g, 4, () => !!g.player.me.boarding)).toBe(true);
  expect(g.player.me.boarding?.out).toBe(out);
  run(g, 0.2);
}

function free(keyboard = false) {
  const p = g.player;
  expect(p.enter === null).toBe(true);
  expect(p.auto === null).toBe(true);
  expect(p.me.auto === null).toBe(true);
  expect(p.me.boarding === null).toBe(true);
  expect(p.me.an.into).toBeNull();
  expect(p.walker.enabled).toBe(true);
  expect(a.who.includes(p.me)).toBe(false);
  if (!a.gone) expect(a.hero).toBe(false);
  const start = { ...p.walker.p };
  g.cam.yaw = Math.atan2(start.x - x, start.z - z);
  if (keyboard) g.input['press']('KeyW');
  else g.input.touch.my = 1;
  run(g, 0.8);
  if (keyboard) g.input['lift']('KeyW');
  else g.input.touch.my = 0;
  expect(Math.hypot(p.x - start.x, p.z - start.z)).toBeGreaterThan(0.5);
}

describe('Entrada e saída interrompidas', () => {
  it('cancela a aproximação e aceita entrar de novo', () => {
    park('marujo', -2.2);
    tap(); run(g, 0.7); expect(g.player.enter?.stage).toBe(0); tap();
    expect(g.player.enter).toBeNull();
    tap(); expect(run(g, 5, () => g.player.auto === a)).toBe(true);
    tap(); expect(run(g, 2, () => !g.player.enter)).toBe(true);
    free();
  });

  for (const id of ['marujo', 'ferrao']) {
    it('desfaz a entrada em ' + id + ' sem ocupar o banco ou prender o freio', () => {
      park(id, 3.4); start(false); tap();
      expect(g.player.me.boarding?.out).toBe(true);
      run(g, 2);
      expect(a.v.ctl.hand).toBe(false);
      free();
    });
  }

  it('devolve o controle ao motorista se desistir antes de tirá-lo do banco', () => {
    park('marujo', 3.4);
    const driver = g.person('zefa', x, y, z);
    const brain = { tick() {} };
    a.board(driver); a.brain = brain;
    start(false);
    expect(a.driver === driver && !a.brain).toBe(true);
    tap(); run(g, 1);
    expect(a.driver === driver && a.brain === brain).toBe(true);
    free();
  });

  it('cancela também a entrada rápida de um ônibus', () => {
    park('circular');
    const door = a.door(0);
    // Leave time to change one's mind before the short door movement ends.
    g.player.warp(door.x + Math.sign(door.x - x) * 3.6, door.y, door.z, 0);
    run(g, 0.25);
    tap();
    expect(run(g, 2, () => g.player.enter?.stage === 1 && g.player.enter.quick)).toBe(true);
    tap(); run(g, 0.6);
    free();
  });

  it('acelera a saída sem voltar a entrar e respeita o bloqueio de uma cena', () => {
    park(); start(true);
    const B = g.player.me.boarding!;
    g.player.locked = true; tap();
    expect(B.rate).toBe(1.32);
    g.player.locked = false; tap();
    expect(B.rate).toBeGreaterThan(1.32);
    run(g, 1.1);
    free();
  });

  for (const out of [false, true]) {
    const direction = out ? 'saída' : 'entrada';
    it('volta a andar se a animação de ' + direction + ' desaparecer', () => {
      park(); start(out);
      g.player.me.boarding = null;
      run(g, 0.1); free();
    });
    it('limita o tempo de uma animação de ' + direction + ' congelada', () => {
      park(); start(out);
      g.player.me.boarding!.rate = 0;
      run(g, 3.2); free();
    });
    it('libera o personagem se o veículo desaparecer durante a ' + direction, () => {
      park(); start(out); g.scrap(a);
      run(g, 0.2); free();
    });
    it('respeita um novo assento definido pela missão durante a ' + direction, () => {
      park(); start(out);
      const p = g.player, next = g.auto('hum', x + 6, y + 0.2, z, 0);
      p.sitIn(next);
      run(g, 2.5);
      expect(p.auto === next && p.me.auto === next && next.driver === p.me).toBe(true);
      expect(a.hero).toBe(false);
      expect(p.enter).toBeNull();
      expect(p.me.boarding).toBeNull();
      expect(p.walker.enabled).toBe(false);
      g.scrap(next);
    });
  }
  it('solta o veículo anterior quando a missão reposiciona o personagem', () => {
    park(); start(false);
    g.player.warp(x + 3, y + 0.1, z);
    expect(a.v.ctl.hand).toBe(false);
    free();
  });
  it('recupera o controle ao perder o assento externamente', () => {
    park(); g.player.sitIn(a); run(g, 0.3);
    a.empty(g.player.me);
    run(g, 0.1); free();
  });
  it('desvincula o motorista mesmo se o carro já tiver liberado a vaga', () => {
    park(); g.player.sitIn(a); run(g, 0.3);
    a.who[0] = null;
    run(g, 0.1);
    expect(a.v.occupied).toBe(false);
    free();
  });
  it('mantém a saída disponível se o controle perde o veículo do passageiro', () => {
    park(); g.player.sitIn(a, 1); run(g, 0.3);
    g.player.auto = null;
    tap(); run(g, 2);
    free();
  });
  it('cancela com F e volta a andar pelo teclado após perder o foco', () => {
    park('marujo', 3.4); start(false);
    const I = g.input;
    I.clear(); I.device = 'teclado'; I['press']('KeyF');
    g.update(1 / 30);
    I['lift']('KeyF');
    expect(g.player.me.boarding?.out).toBe(true);
    run(g, 1);
    free(true);
  });
  it('sai com Y do controle mesmo mantendo o botão pressionado no ônibus', () => {
    park('circular'); g.player.sitIn(a, 1); run(g, 0.3);
    const button = { pressed: true, value: 1 };
    vi.stubGlobal('navigator', { getGamepads: () => [{ connected: true, mapping: 'standard', buttons: [, , , button], axes: [0, 0, 0, 0] }] });
    try {
      run(g, 0.6);
      expect(g.input.device).toBe('gamepad');
      free();
    } finally {
      button.pressed = false; g.input.poll(); g.input.end();
      vi.unstubAllGlobals();
    }
  });
  for (const out of [false, true]) {
    const direction = out ? 'saída' : 'entrada';
    it('libera a porta quando o controle interrompe a ' + direction, () => {
      park(); start(out);
      g.player.enter = null;
      run(g, 0.15);
      free();
    });
    it('limita a ' + direction + ' até se o relógio do clipe parar', () => {
      park(); start(out);
      g.player.me.boarding!.tick = () => {};
      run(g, 3.2);
      free();
    });
  }
  it('solta a porta se o carro capotar enquanto o jogador entra', () => {
    park(); start(false);
    a.v.b.b.setTranslation({ x, y: y + a.v.model.H + 0.1, z }, true);
    a.v.b.b.setRotation({ x: 0, y: 0, z: 1, w: 0 }, true);
    run(g, 0.5);
    expect(a.v.b.u.y).toBeLessThan(0);
    free();
  });
  it('desfaz o embarque do casal e permite trocar de personagem outra vez', () => {
    park('marujo', 3.4);
    const par = g.par = new Par(g, 'teo', x - 1.65, y + 0.1, z - 0.4, 0);
    start(false);
    expect(run(g, 1.5, () => !!par.p.boarding)).toBe(true);
    tap(); run(g, 2);
    expect(par.p.boarding).toBeNull();
    expect(par.p.auto).toBeNull();
    free();
    expect(par.swap()).toBe(true);
    expect(g.player.me.id).toBe('teo');
  });
});

describe('Tempo para entrar com F', () => {
  /** Deixa o jogador a (dx, dz) do centro do carro, virado para ele. */
  function perto(id: string, dx: number, dz: number) {
    a = g.auto(id, x, y + 0.1, z, 0);
    g.player.warp(x + dx, y + 0.1, z + dz, Math.atan2(-dx, -dz));
    run(g, 0.5);
  }
  /** Aperta F e conta os segundos até acontecer o que se espera. */
  function segundos(ate = () => g.player.auto === a, limite = 8) {
    tap();
    let s = 1 / 30;
    for (; !ate() && s < limite; s += 1 / 30) g.update(1 / 30);
    return s;
  }
  /** Empurra o direcional no rumo do carro (1) ou para longe dele (-1). */
  function empurra(para: number) {
    const p = g.player;
    g.cam.yaw = Math.atan2(x - p.x, z - p.z);
    g.input.touch.my = para;
  }

  it('senta depressa a dois passos da porta', () => {
    perto('marujo', 2.9, -1.6);
    expect(segundos()).toBeLessThan(1.9);
  });
  it('corre em volta do carro quando a porta está do outro lado', () => {
    perto('marujo', -2.2, 0);
    expect(segundos()).toBeLessThan(2.85);
  });
  it('monta na moto sem demora', () => {
    perto('ferrao', 2.2, -1);
    expect(segundos()).toBeLessThan(1.35);
  });
  it('entrega o volante assim que senta se o acelerador já está apertado', () => {
    perto('marujo', 2.2, -1);
    segundos(() => g.player.enter?.stage === 1);
    g.input.touch.my = 1;
    expect(run(g, 1, () => g.player.auto === a)).toBe(true);
  });
  it('chega até o banco com o direcional ainda apertado', () => {
    perto('marujo', 2.6, -1.4);
    empurra(1);
    segundos(() => !g.player.enter, 4);
    expect(g.player.auto === a).toBe(true);
  });
  it('mantém W e F pressionados do início da corrida até dirigir', () => {
    perto('marujo', 2.6, -1.4);
    const I = g.input;
    g.cam.yaw = Math.atan2(x - g.player.x, z - g.player.z);
    I.device = 'teclado'; I['press']('KeyW'); I['press']('KeyF');
    run(g, 2);
    expect(g.player.auto === a && a.v.ctl.gas > 0).toBe(true);
  });
  for (const hz of [10, 15, 30, 60]) {
    it('aceita o botão com o analógico do celular mantido a ' + hz + ' fps', () => {
      perto('marujo', -2.2, 0);
      empurra(1);
      const step = 1 / hz;
      g.input.tap('veiculo', true); g.update(step); g.input.tap('veiculo', false);
      run(g, 0.2, undefined, step);
      g.input.tap('veiculo', true); g.update(step); g.input.tap('veiculo', false);
      expect(run(g, 3, () => g.player.auto === a, step)).toBe(true);
    });
  }
  it('desiste quando o jogador solta o direcional e volta a empurrar', () => {
    perto('marujo', -2.2, 0);
    empurra(1); tap(); run(g, 0.2);
    g.input.touch.my = 0; run(g, 0.1);
    expect(g.player.enter?.stage).toBe(0);
    empurra(-1); run(g, 0.1);
    expect(g.player.enter).toBeNull();
  });
  it('aceita uma nova direção apontada para o carro durante a aproximação', () => {
    perto('marujo', -2.2, 0);
    tap(); run(g, 0.4);
    empurra(1);
    expect(run(g, 3, () => g.player.auto === a)).toBe(true);
  });
  it('desiste quando o jogador vira o direcional para outro lado', () => {
    perto('marujo', -2.2, 0);
    empurra(1); tap(); run(g, 0.4);
    expect(g.player.enter?.stage).toBe(0);
    g.input.touch.my = -1; run(g, 0.1);
    expect(g.player.enter).toBeNull();
  });
  for (const [onde, lado] of [['na frente', 1], ['atrás', -1]] as const) {
    it('aceita F ' + onde + ' do carro', () => {
      perto('marujo', 0, 3.2 * lado);
      expect(g.player.near?.a === a).toBe(true);
      expect(segundos()).toBeLessThan(2.6);
    });
  }
  it('não para diante de um poste no lugar exato da porta', () => {
    a = g.auto('marujo', x, y + 0.1, z, 0);
    const q = standAt(a, 0), P = a.v.b.at(q.x + 0.12, 0, q.z - 0.1, { x: 0, y: 0, z: 0 });
    const poste = g.phys.bloco([[P.x, y + 1.5, P.z, 0.06, 1.5, 0.06, 0]]);
    try {
      g.player.warp(x + 2.9, y + 0.1, z - 1.6, -1.2); run(g, 0.5);
      expect(g.player.near?.a === a).toBe(true);
      expect(segundos()).toBeLessThan(2.6);
    } finally { g.phys.w.removeCollider(poste, false); }
  });
  it('desvia de um poste no meio do caminho até a porta', () => {
    a = g.auto('marujo', x, y + 0.1, z, 0);
    const q = standAt(a, 0), P = a.v.b.at(q.x, 0, q.z, { x: 0, y: 0, z: 0 }), de = { x: x + 3.6, z: z - 1.2 };
    const poste = g.phys.bloco([[P.x + (de.x - P.x) * 0.55, y + 1.5, P.z + (de.z - P.z) * 0.55, 0.08, 1.5, 0.08, 0]]);
    try {
      g.player.warp(de.x, y + 0.1, de.z, -1.5); run(g, 0.5);
      expect(segundos()).toBeLessThan(2.6);
    } finally { g.phys.w.removeCollider(poste, false); }
  });
  it('devolve o controle quando há um muro entre o jogador e o carro', () => {
    a = g.auto('marujo', x, y + 0.1, z, 0);
    const muro = g.phys.bloco([[x + 2.2, y + 1.5, z, 0.1, 1.5, 6, 0]]);
    try {
      g.player.warp(x + 2.9, y + 0.1, z - 0.4, -1.5); run(g, 0.5);
      expect(g.player.near?.a === a).toBe(true);
      expect(segundos(() => !g.player.enter)).toBeLessThan(1.8);
      expect(g.player.auto).toBeNull();
      expect(g.player.x).toBeGreaterThan(x + 2.3);
    } finally { g.phys.w.removeCollider(muro, false); }
  });
  it('não atravessa um muro fino entre o jogador e a porta', () => {
    a = g.auto('marujo', x, y + 0.1, z, 0);
    const q = standAt(a, 0), muro = g.phys.bloco([[x + q.x + 0.4, y + 1.5, z, 0.05, 1.5, 6, 0]]);
    try {
      g.player.warp(x + q.x + 0.8, y + 0.1, z + q.z, -1.5); run(g, 0.5);
      expect(g.player.near?.a === a).toBe(true);
      expect(segundos(() => !g.player.enter)).toBeLessThan(1.8);
      expect(g.player.auto).toBeNull();
      expect(g.player.x).toBeGreaterThan(x + q.x + 0.5);
    } finally { g.phys.w.removeCollider(muro, false); }
  });
  for (const [onde, id, dx, dz] of [['ao lado da porta', 'marujo', 2.9, -1.6], ['dando a volta no carro', 'marujo', -2.2, 0], ['no bugue', 'duna', -2.2, 0], ['na moto', 'ferrao', 2.9, -1.6]] as const) {
    it('emenda a passada da corrida na entrada, sem as pernas saltarem: ' + onde, () => {
      perto(id, dx, dz);
      const r = g.player.me.an.r, pernas = () => [B.footL, B.footR, B.shinL, B.shinR].map((o) => r.point(o, 0, 0, 0, [0, 0, 0]));
      tap();
      let antes = pernas(), salto = 0, parado = 0;
      for (let s = 0; s < 4 && parado < 0.35; s += 1 / 60) {
        g.update(1 / 60);
        const agora = pernas();
        agora.forEach((q, i) => { salto = Math.max(salto, Math.hypot(q[0] - antes[i][0], q[1] - antes[i][1], q[2] - antes[i][2])); });
        antes = agora;
        if (g.player.enter?.stage === 1) parado += 1 / 60;
      }
      expect(parado).toBeGreaterThan(0.3);
      // The feet of a sprinter pass the body at some 14 m/s.
      expect(salto).toBeLessThan(0.24);
    });
  }
  it('consegue montar depois de esbarrar em um pedestre a caminho da moto', () => {
    perto('ferrao', 2.9, -1.6);
    const ped = g.person('p_shirt', x + 1.7, y + 0.05, z - 0.8);
    try {
      expect(segundos()).toBeLessThan(2.6);
      expect(g.player.auto === a).toBe(true);
    } finally { g.dismiss(ped); }
  });
  describe('com a tecla apertada de novo, por pressa', () => {
    /** Aperta F a cada tantos segundos, durante um tempo. */
    function insiste(cada: number, tempo: number) {
      for (let t = 0, falta = 0; t < tempo; t += 1 / 30, falta -= 1 / 30) {
        if (falta > 0.001) { g.update(1 / 30); continue; }
        tap(); falta = cada;
      }
    }
    it('um toque enquanto o personagem está ocupado não bloqueia o próximo', () => {
      perto('marujo', 2.9, -1.6);
      g.player.busy = 0.1; tap(); run(g, 0.15);
      expect(g.player.enter).toBeNull();
      expect(segundos()).toBeLessThan(1.9);
    });
    it('dois toques seguidos levam ao banco', () => {
      perto('marujo', 2.9, -1.6);
      tap(); run(g, 0.2);
      expect(g.player.canCancelEntry).toBe(false);
      expect(segundos()).toBeLessThan(1.9);
    });
    it('quem não para de apertar entra e fica no carro', () => {
      perto('marujo', 2.9, -1.6);
      insiste(0.4, 3); run(g, 2);
      expect(g.player.auto === a).toBe(true);
      expect(g.player.enter).toBeNull();
    });
    it('vale também para a entrada rápida de um ônibus', () => {
      park('circular');
      const door = a.door(0);
      g.player.warp(door.x, door.y, door.z, 0); run(g, 0.25);
      insiste(0.2, 1); run(g, 1);
      expect(g.player.auto === a).toBe(true);
    });
    it('na saída, quem insiste desce e não entra outra vez', () => {
      perto('marujo', 2.2, -1);
      g.player.sitIn(a); run(g, 1);
      insiste(0.3, 3); run(g, 2);
      expect(g.player.auto).toBeNull();
      expect(g.player.enter).toBeNull();
    });
    it('depois de uma pausa, F ainda cancela e outro F entra', () => {
      perto('marujo', -3, 0.2);
      tap(); run(g, 0.8);
      expect(g.player.enter?.stage).toBe(0);
      expect(g.player.canCancelEntry).toBe(true);
      tap(); expect(g.player.enter).toBeNull();
      tap(); expect(g.player.enter?.stage).toBe(0);
    });
  });
  it('senta também o acompanhante, que dá a volta no carro', () => {
    perto('marujo', 2.2, -1.2);
    const par = g.par = new Par(g, 'teo', x + 3, y + 0.1, z - 1.6, 0);
    run(g, 0.4);
    expect(segundos(() => par.p.auto === a)).toBeLessThan(3.4);
  });
});
