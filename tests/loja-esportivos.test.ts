import { expect, it, vi } from 'vitest';
import { exportGame, fresh, importGame, loadGame } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import type { Game } from '../src/game/game.ts';
import { classificados, ESPORTE, veiculos } from '../src/game/shops.ts';
import { ESPORTIVOS } from '../src/physics/esportivos.ts';
import { naRodovia } from '../src/world/leito.ts';
import { caminho } from '../src/world/rodovias.ts';
import { newGame, run } from './headless.ts';

const arquivos = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => arquivos.get(k) ?? null,
  setItem: (k: string, v: string) => arquivos.set(k, v),
  removeItem: (k: string) => arquivos.delete(k),
});

it('mostra todos os esportivos por preço, com foto e ficha tanto na loja quanto no celular', () => {
  const g = { lay: { spots: {} } } as Game, d = {} as Director;
  for (const loja of [veiculos(g, d, 'terra'), classificados(g, d)]) {
    const aba = loja.abas!.indexOf(ESPORTE);
    expect(aba).toBeGreaterThan(0);
    const itens = loja.items(aba);
    expect(itens).toHaveLength(30);
    expect(itens.map(i => i.esportivo)).toEqual([...ESPORTIVOS].sort((a, b) => a.preco - b.preco));
    for (const i of itens) {
      const c = i.esportivo!;
      expect(i.name[0]).toBe(c.nome);
      expect(i.pic).toBe('assets/classificados/' + c.id + '.webp');
      expect(i.price).toBe(c.preco);
      expect(i.note).toContain(String(c.ano));
      expect(i.note).toContain(String(c.hp));
      expect(i.note).toContain(String(c.top));
    }
  }
});

async function partida() {
  const g = await newGame(), s = g.lay.spots.praca;
  g.spawnPlayer('teo', s.x, s.y, s.z, 0);
  const d = g.dir = new Director(g);
  d.load(fresh());
  d.couple('teo');
  run(g, .8);
  return { g, d, p: g.player, m: g.mundo };
}

it('devolve o carro ao sair na cidade e não deixa registrá-lo na garagem de graça', async () => {
  const { g, d, p } = await partida(), saldo = p.money;
  expect(d.testar('br111')).toBe(false);
  expect(d.testar('sp01')).toBe(true);
  const a = p.auto!;
  expect(a.id).toBe('sp01');
  expect(a.stolen).toBe(false);
  expect(g.owned(a)).toBe(false);
  expect(d.testar('sp02')).toBe(false);
  expect(d.keep(a)).toBe(false);
  expect(d.buyCar(a.id, a.c1, a.c2)).toBe(false);
  p.leave(true);
  expect(a.locked).toBe(true);
  expect(p.money).toBe(saldo);
  expect(d.save.garage).toHaveLength(0);
  expect(d.snapshot().mundo?.veiculo).toBeUndefined();
});

it('retoma o teste ao salvar no acostamento e só transfere o carro ao pagar o valor integral', async () => {
  const { g, d, p, m } = await partida();
  expect(d.testar('sp02')).toBe(true);
  const a = p.auto!;
  const via = caminho('saotelmo', 'ouroalto').trechos[0].via;
  const q = naRodovia(via, 24_000, 4);
  a.v.b.b.setTranslation({ ...m.local(q), y: q.y + .12 }, true);
  a.v.b.read(); a.v.b.keep();
  m.atualizar(.1);
  expect(m.exterior).toBe(true);
  p.leave(true);
  expect(a.locked).toBe(false);
  const s = importGame(exportGame(d.snapshot()))!;
  expect(s.mundo!.veiculo).toMatchObject({ id: 'sp02', dono: -1, teste: true });
  expect(s.garage).toHaveLength(0);
  g.scrap(a);
  d.load(s);
  const b = p.auto!;
  expect(m.posicao().x).toBeCloseTo(q.x);
  expect(m.posicao().z).toBeCloseTo(q.z);
  expect(b.tag).toBe('teste');
  expect(d.keep(b)).toBe(false);
  const chegada = naRodovia(via, 99_000, 4);
  b.v.b.b.setTranslation({ ...m.local(chegada), y: chegada.y + .12 }, true);
  b.v.b.read(); b.v.b.keep();
  expect(m.atualizar(.1)).toBe(true);
  const emTransito = loadGame()!;
  expect(emTransito.cidade).toBe('ouroalto');
  expect(emTransito.mundo?.veiculo).toMatchObject({ id: b.id, dono: -1, teste: true });

  const loja = classificados(g, d);
  const oferta = loja.items(loja.abas!.indexOf(ESPORTE)).find(i => i.esportivo?.id === b.id)!;
  p.money = oferta.price;
  expect(oferta.buy()).toBe(true);
  expect(p.money).toBe(0);
  expect(p.auto).toBe(b);
  expect(g.owned(b)).toBe(true);
  expect(d.save.garage).toHaveLength(1);
  expect(d.owned.get(0)).toBe(b);
  const comprado = importGame(exportGame(d.snapshot()))!;
  expect(comprado.mundo?.veiculo?.dono).toBe(0);
  expect(comprado.mundo?.veiculo?.teste).toBeUndefined();
});
