import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { exportGame, fresh, importGame, loadGame, SAVE_ERROR, storeGame } from '../src/core/save.ts';
import { SIDES } from '../src/game/activities.ts';
import { Director } from '../src/game/director.ts';
import type { Game } from '../src/game/game.ts';
import { carimba, id, postaisDe } from '../src/game/passaporte.ts';
import { parte, pula } from '../src/game/viagem.ts';
import { MISSIONS } from '../src/story/missions.ts';
import type { FailInfo, Hud } from '../src/ui/hud.ts';
import { missionPanel, pausePage, savePanel, settingsPanel, statsPanel } from '../src/ui/menu.ts';
import { abreCidade } from '../src/world/cidades/index.ts';
import { newGame } from './headless.ts';

const files = new Map<string, string>();
const storage = { getItem: (k: string) => files.get(k) ?? null, setItem: (k: string, v: string) => files.set(k, v) };
let g: Game, d: Director;
async function city(name: string) {
  const game = await newGame({}, 60, name), z = game.lay.spots.zefa;
  game.spawnPlayer('teo', z.x, z.y, z.z, z.r);
  game.dir = new Director(game);
  return game;
}
beforeAll(async () => { g = await city('saotelmo'); d = g.dir!; });
beforeEach(() => {
  files.clear();
  vi.stubGlobal('localStorage', storage);
  d.quiet = false; d.reset(); d.load(fresh()); g.player.control = true;
});
afterEach(() => { g.hud = null; d.quit(); vi.unstubAllGlobals(); });

/** The menu is built from text nodes and buttons. Exercise the same clicks as in the browser. */
class Elemento extends EventTarget {
  children: Elemento[] = [];
  tag: string;
  label: string;
  classList = { toggle() {}, add() {}, remove() {} };
  style = { setProperty() {} };
  dataset = {};
  constructor(tag: string, label = '') { super(); this.tag = tag; this.label = label; }
  setAttribute() {}
  appendChild(node: Elemento) { this.children.push(node); }
  prepend(...nodes: Elemento[]) { this.children.unshift(...nodes); }
  append(...nodes: Elemento[]) { this.children.push(...nodes); }
  replaceChildren(...nodes: Elemento[]) { this.children = nodes; }
  get textContent(): string { return this.label + this.children.map((q) => q.textContent).join(''); }
  set textContent(value: string) { this.label = value; this.children = []; }
  button(label: string): Elemento | undefined {
    if (this.tag === 'button' && this.textContent === label) return this;
    for (const child of this.children) { const b = child.button(label); if (b) return b; }
  }
  click(label: string) { this.button(label)!.dispatchEvent(new Event('click', { cancelable: true })); }
}
function menu(game = g) {
  vi.stubGlobal('document', { createElement: (tag: string) => new Elemento(tag), createTextNode: (text: string) => new Elemento('', text) });
  return { g: game, style() {}, open2: vi.fn() } as unknown as Hud;
}

it('recarregar a qualidade gráfica no título preserva o jogo salvo', () => {
  const save = { ...fresh(), done: ['m1'], money: 2300 };
  expect(storeGame(save)).toBe(true);
  const reload = vi.fn();
  vi.stubGlobal('location', { reload });
  d.quiet = true; g.set.quality = 'auto';
  const panel = settingsPanel(menu(), () => {}) as unknown as Elemento;
  panel.click('Imagem'); panel.click('Baixa'); panel.click('Recarregar agora');
  expect(reload).toHaveBeenCalledOnce();
  expect(loadGame()).toEqual(save);
});

it('recusa arquivos incompletos ou corrompidos antes de substituir o progresso', () => {
  const s = fresh();
  expect(importGame(exportGame(s))).toEqual(s);
  expect(importGame('{"v":1,"done":[]}')).toBeNull();
  for (const bad of [{ camisas: null }, { hero: 'x' }, { x: null }, { guns: { punho: null } }, { mail: [null] }, { garage: [{}] }, { pedidos: [{ itens: null }] }, { weather: 'x' }]) {
    expect(importGame(JSON.stringify({ ...s, ...bad })), JSON.stringify(bad)).toBeNull();
  }
  const carona = { id: 'joaninha', c1: 0, c2: 0, box: false, kit: '', dirt: 0, hp: 500, dono: 0 };
  expect(importGame(JSON.stringify({ ...s, chega: 'estrada', carona }))).toBeNull();
  expect(importGame(JSON.stringify({ ...s, chega: 'estrada', carona: { ...carona, dono: -1 } }))?.carona?.id).toBe('joaninha');
  files.set('vento-sul.jogo', JSON.stringify({ ...s, camisas: null }));
  expect(loadGame()).toBeNull();
});

it('abre o formato original v1 com roupas por conjunto, armadura e apenas uma protagonista', () => {
  const antigo = {
    v: 1, done: ['m1'], best: { m1: { t: 45, medal: 2 } }, money: 1200,
    guns: { punho: { mag: 0, ammo: 0 }, pistola: { mag: 3, ammo: 16 } }, gun: 'pistola', outfit: 3, outfits: [0, 3],
    garage: [{ id: 'joaninha', c1: 0x113355, c2: 0x884422, box: false, kit: '' }],
    pipas: [1, 2], sabores: ['RJ'], races: { taxi: 17 }, flags: {}, stats: { km: 38 }, mail: [{ from: 'zefa', key: 'm1', seen: true }],
    x: 185, y: 13.3, z: 354, yaw: -1.83, time: 8.5, weather: 'limpo', armor: 53, chute: false, played: 235,
  };
  files.set('vento-sul.jogo', JSON.stringify(antigo));
  const s = loadGame()!;
  expect(s).toMatchObject({ hero: 'teo', cidade: 'saotelmo', camisas: { teo: '', nando: '' }, veste: { teo: { blusa: 'jaqueta.3' } },
    money: 1200, gun: 'pistola', colete: 'tatico', coletes: { tatico: 53 }, garage: antigo.garage, imoveis: {}, postais: [] });
  expect(importGame(exportGame(s))).toEqual(s);
});

it('avisa quando o armazenamento está cheio e mantém o saldo para baixar', () => {
  expect(d.store()).toBe(true);
  const saldo = g.player.money;
  g.player.money += 123;
  vi.stubGlobal('localStorage', { ...storage, setItem() { throw new Error('quota'); } });
  const panel = savePanel(menu(), () => {}) as unknown as Elemento;
  panel.click('Salvar agora');
  expect(panel.children[0].textContent).toBe(SAVE_ERROR[0]);
  expect(loadGame()?.money).toBe(saldo);
  expect(importGame(exportGame(d.save))?.money).toBe(saldo + 123);
});

it('preserva o jogo ao sair se o salvamento falhar e permite baixar ou cancelar', () => {
  const h = menu(), push = vi.fn(), back = vi.fn(), clear = vi.fn(), toast = vi.fn();
  Object.assign(h, { pages: { remember() {}, push, back, clear }, onQuit: vi.fn(), toast });
  g.hud = h;
  vi.stubGlobal('localStorage', { ...storage, setItem() { throw new Error('quota'); } });
  const page = pausePage(h).el as unknown as Elemento;
  page.click('Tela inicial');
  expect(clear).not.toHaveBeenCalled();
  expect(h.onQuit).not.toHaveBeenCalled();
  const dialog = push.mock.calls[0][0].el as Elemento;
  expect(dialog.textContent).toContain(SAVE_ERROR[0]);
  expect(dialog.button('Baixar arquivo')).toBeTruthy();
  dialog.click('Cancelar');
  expect(back).toHaveBeenCalledOnce();
  page.click('Tela inicial');
  expect(toast).toHaveBeenCalledOnce();
  (push.mock.calls[1][0].el as Elemento).click('Sair sem salvar');
  expect(h.onQuit).toHaveBeenCalledOnce();
});

it('sem espaço para gravar, não embarca nem cobra a passagem', () => {
  const saldo = g.player.money = 5000;
  expect(d.store()).toBe(true);
  vi.stubGlobal('localStorage', { ...storage, setItem() { throw new Error('quota'); } });
  const viaja = vi.fn();
  g.hud = { viaja, toast: vi.fn() } as unknown as Hud;
  expect(parte(g, 'novaneblina', 'onibus')).toBe(false);
  expect(pula(g.hud, d.save, 'novaneblina')).toBe(false);
  expect(viaja).not.toHaveBeenCalled();
  expect(g.player.money).toBe(saldo);
  expect(d.save).toMatchObject({ money: saldo, cidade: 'saotelmo', chega: '' });
  expect(loadGame()).toMatchObject({ money: saldo, cidade: 'saotelmo', chega: '' });
});

it('grava o prêmio junto ao último postal, sem pagar de novo com a animação', () => {
  const list = postaisDe(), last = list.at(-1)!.k, saldo = g.player.money;
  d.save.postais = list.slice(0, -1).map((p) => id(p.k));
  carimba(g, d, last);
  expect(loadGame()?.money).toBe(saldo + 400);
  expect(loadGame()?.postais).toContain(id(last));
  carimba(g, d, last);
  for (let n = 0; n < 180; n++) g.combat.tick(1 / 30);
  expect(g.player.money).toBe(saldo + 400);
});

it('conta a alta do jogador na UPA, sem contar mortes de terceiros', () => {
  const p = g.player, q = g.person('p_lady', p.x + 20, p.y, p.z, 0);
  g.died(q, p.me, 'tiro'); g.dismiss(q);
  expect(p.stats.mortes).toBe(1);
  expect(statsPanel(menu()).textContent).toContain('Idas à UPA0');
  p.me.dead = true; d.update(1.6);
  expect(statsPanel(menu()).textContent).toContain('Idas à UPA1');
  expect(loadGame()?.stats.upas).toBe(1);
});

it('zera estatísticas ao trocar de jogo e restaura só os dados presentes no arquivo', () => {
  const p = g.player;
  p.stats.km = 143; p.stats.upas = 4;
  d.reset(); d.load(fresh());
  expect(Object.values(p.stats).every((n) => n === 0)).toBe(true);
  p.stats.upas = 3;
  d.load({ ...fresh(), stats: { km: 7 } });
  expect(p.stats).toMatchObject({ km: 7, upas: 0 });
});

it('desafios de outras cidades não completam as atividades pendentes de São Telmo', () => {
  const s = d.save;
  s.done = MISSIONS.map((m) => m.id); s.sabores = Array.from({ length: 27 }, (_, i) => String(i)); s.pipas = Array.from({ length: 30 }, (_, i) => i);
  s.races = Object.fromEntries(SIDES.slice(0, -2).map((m) => [m.id, 61]));
  const h = menu(), total = () => statsPanel(h).children[0].textContent;
  const before = total(); s.races.beleza = 120; s.races.aniversario = 105;
  expect(total()).toBe(before); expect(total()).not.toContain('100%');
  for (const m of SIDES.slice(-2)) s.races[m.id] = 61;
  expect(total()).toContain('100%');
  s.pipas.pop(); expect(total()).toContain('99%');
  s.pipas.push(29); s.sabores.pop(); expect(total()).toContain('99%');
});

it('oferece pular a etapa na segunda falha, sem contar o reinício manual', () => {
  d.start(MISSIONS[0]); d.run!.retry();
  const skips: boolean[] = [];
  g.hud = new Proxy({ fail(info: FailInfo | null) { if (info) skips.push(!!info.skip); } }, { get: (o, k) => Reflect.get(o, k) ?? (() => {}) }) as unknown as Hud;
  for (let n = 0; n < 2; n++) { d.run!.fail(['teste', 'test', 'prueba']); d.update(0.02); d.retry(); }
  expect(skips).toEqual([false, true]);
});

it('identifica Nando quando ele é preso durante uma atividade', () => {
  d.couple('nando'); d.start(SIDES.find((m) => m.id === 'taxi')!); d.run!.tick(0.03);
  g.police!.force(1); g.police!.cuff();
  for (let i = 0; i < 80; i++) g.combat.tick(1 / 30);
  expect(d.run!.failed?.[0]).toBe('Nando foi detido.');
});

it('guarda a chegada na outra cidade e oferece viajar para atividades de São Telmo', async () => {
  d.save.done = ['m1']; pula({ viaja() {} }, d.save, 'novaneblina');
  try {
    const dest = await city('novaneblina'), director = dest.dir!;
    director.load(loadGame()!);
    const saved = loadGame()!, p = dest.player;
    expect(saved).toMatchObject({ cidade: 'novaneblina', chega: '', x: p.x, y: p.y, z: p.z, yaw: p.me.yaw });
    director.reset(); director.load(saved);
    expect(p.x).toBe(saved.x); expect(p.z).toBe(saved.z);
    const h = menu(dest), panel = missionPanel(h) as unknown as Elemento;
    const taxi = panel.children.find((e) => e.textContent.includes('Turno no táxi'))!;
    expect(taxi.button('Marcar no mapa')).toBeUndefined();
    taxi.click('Viajar'); expect(h.open2).toHaveBeenCalledWith('cidades');
    expect(director.way).toBeNull();
  } finally { await abreCidade('saotelmo'); }
});
