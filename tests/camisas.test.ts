// Fan shirts and outfits: one for every club without using anything that belongs to it, put on from the bag, on either of the two.
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { COLS, ROW } from '../src/actors/rig.ts';
import { fresh } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import type { Game } from '../src/game/game.ts';
import { CAMISAS, camisa } from '../src/gfx/camisas.ts';
import { Mochila } from '../src/ui/mochila.ts';
import { newGame, run } from './headless.ts';

let g: Game; const S = () => g.dir!.save, alfa = (slot: number) => g.crowd.data[(slot * ROW + COLS + 2) * 4 + 3], /** the top somebody has on */ blusa = (slot: number) => g.guarda.filas.get(slot)!.quer[2];
beforeAll(async () => { g = await newGame(); const s = g.lay.spots.praca; g.spawnPlayer('teo', s.x, s.y + 0.1, s.z, 0); g.dir = new Director(g); }, 60000);
beforeEach(() => { const s = g.lay.spots.praca; g.dir!.load({ ...fresh(), x: s.x, y: s.y, z: s.z, time: 11 }); g.dir!.couple('teo'); run(g, 0.3); });

describe('as camisas', () => {
  it('há uma para cada clube das duas divisões e para os que subiram, e a da torcida Fogoró', () => {
    expect(CAMISAS.length).toBe(45); expect(new Set(CAMISAS.map((q) => q.id)).size).toBe(45); expect(new Set(CAMISAS.map((q) => q.nome)).size).toBe(45); const uf: Record<string, number> = {}; for (const q of CAMISAS) uf[q.uf] = (uf[q.uf] ?? 0) + 1; expect(uf).toEqual({ RJ: 5, SP: 12, MG: 4, RS: 3, PR: 5, SC: 3, BA: 2, PE: 3, CE: 2, AL: 1, PA: 1, MT: 1, GO: 3 }); const f = camisa('fogoro')!; expect(f.nome).toContain('Fogoró'); expect(f.s).toBe('caneca');
  });
  it('nenhuma usa nome de clube', () => {
    const clubes = /flamengo|fluminense|botafogo|vasco|palmeiras|corinthians|santos\b.*fc|bragantino|novorizontino|ponte preta|ferrovi[aá]ria|cruzeiro|atl[eé]tico|athletic|am[eé]rica|gr[eê]mio|internacional|juventude|athletico|coritiba|oper[aá]rio|londrina ec|chapecoense|crici[uú]ma ec|ava[ií]|bahia|vit[oó]ria|sport|n[aá]utico|santa cruz|crb|remo\b|goi[aá]s|vila nova/i; for (const q of CAMISAS) expect(q.nome, q.id).not.toMatch(clubes);
  });
  it('letras e símbolo aparecem sobre qualquer listra: a tinta nunca é igual ao contorno', () => { for (const q of CAMISAS) { const [t, o] = q.letra ?? [q.tinta, q.contorno]; expect(t, q.id).not.toBe(o); } });
});

describe('na mochila', () => {
  it('Enter veste, Enter de novo tira', () => {
    const m = new Mochila(g.player), me = g.player.me; m.abre('torcidas'); const L = m.pecas(); expect(L.length).toBe(45); const i = CAMISAS.findIndex((q) => q.id === 'fogoro'); m.aponta(L[i]); expect(m.confirma()).toBe('fica'); expect(S().camisas.teo).toBe('fogoro'); expect(me.camisa).toBe('fogoro'); expect(blusa(me.slot)).toBe('teo.camisa'); expect(alfa(me.slot)).toBe(2); expect(m.confirma()).toBe('fica'); expect(S().camisas.teo).toBe(''); expect(blusa(me.slot)).toBe('teo.jaqueta'); expect(alfa(me.slot)).toBe(1);
  });
  it('dá para vestir o par, cada um com a sua', () => {
    const m = new Mochila(g.player), N = g.par!.p; m.abre('torcidas'); m.aponta(m.pecas()[0]); m.confirma(); m.outro(); expect(m.quem).toBe('nando'); m.aponta(m.pecas()[3]); m.confirma(); expect(g.player.me.camisa).toBe(CAMISAS[0].id); expect(N.camisa).toBe(CAMISAS[3].id); expect(alfa(N.slot)).toBe(3); expect(blusa(N.slot)).toBe('nando.camisa');
  });
  it('escolher uma blusa tira a camisa de torcida', () => {
    const m = new Mochila(g.player); m.abre('torcidas'); m.aponta(m.pecas()[5]); m.confirma(); expect(g.player.me.camisa).not.toBe(''); m.abre('roupas'); m.aponta(m.pecas().find((q) => q.camada === 'blusa' && q.tem)!); expect(m.confirma()).toBe('fica'); expect(S().camisas.teo).toBe(''); expect(g.player.me.camisa).toBe(''); expect(alfa(g.player.me.slot)).toBe(1);
  });
  it('com a polícia olhando ninguém troca de roupa', () => { const m = new Mochila(g.player), p = g.police!; m.abre('torcidas'); m.aponta(m.pecas()[2]); p.level = 2; p.seen = true; expect(m.confirma()).toBe('nao'); p.seen = false; expect(m.confirma()).toBe('fica'); p.level = 0; });
});

it('a camisa volta com o jogo salvo e acompanha a troca de personagem', () => {
  S().camisas.teo = 'mare'; S().camisas.nando = 'uva'; g.dir!.load(structuredClone(S())); g.dir!.couple('teo'); run(g, 0.3); expect(g.player.me.camisa).toBe('mare'); expect(g.par!.p.camisa).toBe('uva'); g.dir!.load(structuredClone(S())); g.dir!.couple('nando'); run(g, 0.3); expect(g.player.me.id).toBe('nando'); expect(g.player.me.camisa).toBe('uva'); const { camisas: _, ...velho } = structuredClone(S()); g.dir!.load({ ...fresh(), ...velho }); g.dir!.couple('teo'); expect(g.player.me.camisa).toBe('');
});
