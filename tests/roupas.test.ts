// The wardrobe in layers: every garment exists for whoever may wear it, is bought, tried on and put on one by one, and old saved games keep their clothes.
import { existsSync, statSync } from 'node:fs';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { COLS, ROW } from '../src/actors/rig.ts';
import { exportGame, fresh, importGame } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import type { Game } from '../src/game/game.ts';
import { CAMADAS, DE_CASA, MODELOS, PADRAO, conjunto, cores, doConjunto, doTipo, existe, pecas, precoDe, retratoDe, tingidas, tom, type Quem } from '../src/game/roupas.ts';
import { roupas, armas } from '../src/game/shops.ts';
import { COLETES, type Colete } from '../src/game/weapons.ts';
import * as camisas from '../src/gfx/camisas.ts';
import { LOCAIS } from '../src/gfx/estampas.ts';
import { OUTFITS } from '../src/story/cast.ts';
import { Mochila } from '../src/ui/mochila.ts';
import { newGame, run } from './headless.ts';

let g: Game; const S = () => g.dir!.save, me = () => g.player.me, veste = () => g.guarda.filas.get(me().slot)!.quer, OS: Quem[] = ['teo', 'nando'], arquivo = (id: string) => `public/assets/p/${id}.glb`;
beforeAll(async () => { g = await newGame(); const s = g.lay.spots.praca; g.spawnPlayer('teo', s.x, s.y + 0.1, s.z, 0); g.dir = new Director(g); }, 60000);
beforeEach(() => { const s = g.lay.spots.praca; g.dir!.load({ ...fresh(), x: s.x, y: s.y, z: s.z, time: 11, money: 5000 }); g.dir!.couple('teo'); run(g, 0.2); });

describe('o catálogo', () => {
  it('tem blusas, calças e calçados de sobra para os dois', () => { for (const q of OS) { expect(doTipo('blusa', q).length).toBeGreaterThan(7); expect(doTipo('calca', q).length).toBeGreaterThan(4); expect(doTipo('pe', q).length).toBe(6); } expect(Object.keys(MODELOS).length).toBeGreaterThan(20); });
  it('cada peça, colete e bota por baixo da calça existe para quem pode vestir, e nenhuma pesa demais', () => {
    for (const q of OS) for (const c of CAMADAS) for (const m of doTipo(c.id, q)) { const L = [m, ...(MODELOS[m].cano ? [m + '_c'] : [])]; for (const n of L) { expect(existsSync(arquivo(`${q}.${n}`)), `${q}.${n}`).toBe(true); expect(statSync(arquivo(`${q}.${n}`)).size, `${q}.${n}`).toBeLessThan(330000); } }
    for (const q of OS) for (const c of Object.keys(COLETES)) for (const n of [c, c + '_g']) expect(existsSync(arquivo(`${q}.${n}`)), `${q}.${n}`).toBe(true);
  });
  it('cada peça e cada conjunto tem retrato', () => { for (const q of OS) { for (const c of CAMADAS) for (const m of doTipo(c.id, q)) MODELOS[m].tons.forEach((_, i) => expect(existsSync('public/' + retratoDe(q, `${m}.${i}`)), retratoDe(q, `${m}.${i}`)).toBe(true)); OUTFITS.forEach((_, i) => expect(existsSync('public/' + retratoDe(q, i)), retratoDe(q, i)).toBe(true)); for (const c of Object.keys(COLETES)) expect(existsSync('public/' + retratoDe(q, c)), c).toBe(true); } });
  it('bota e meia ficam por baixo da calça comprida e à mostra na perna nua', () => { expect(pecas('nando', PADRAO.nando)[0]).toBe('nando.tenis_c'); expect(pecas('teo', { ...PADRAO.teo, calca: 'legging.0' })[0]).toBe('teo.botina'); expect(pecas('teo', { blusa: 'camisa.0', calca: 'jeans.0', pe: 'texana.0' })).toEqual(['teo.texana_c', 'teo.jeans', 'teo.camisa']); expect(pecas('teo', { blusa: 'camisa.0', calca: 'short.0', pe: 'texana.0' })[0]).toBe('teo.texana'); });
  it('o colete é mais largo por cima da jaqueta', () => { expect(pecas('nando', PADRAO.nando, '', 'pesado')).toContain('nando.pesado_g'); expect(pecas('nando', { ...PADRAO.nando, blusa: 'camisa.0' }, '', 'pesado')).toContain('nando.pesado'); expect(pecas('nando', PADRAO.nando, 'fogoro', 'leve')).toContain('nando.leve'); });
});

describe('o guarda-roupa', () => {
  it('jogo antigo guarda as roupas que tinha', () => {
    const { armario: _a, veste: _v, ...r } = fresh(), velho = JSON.stringify({ ...r, outfit: 3, outfits: [0, 3, 9], looks: { teo: 3, nando: 9 } }), s = importGame(velho)!; expect(s.veste).toEqual({ teo: conjunto(3, 'teo'), nando: conjunto(9, 'nando') }); for (const id of [...DE_CASA, ...doConjunto(3), ...doConjunto(9)]) expect(s.armario, id).toContain(id); expect(s.armario.length).toBe(new Set(s.armario).size); expect('looks' in s).toBe(false); expect(importGame(exportGame(s))).toEqual(s);
  });
  it('peça que não existe mais volta para a de sempre', () => { const s = fresh(); s.veste.teo.pe = 'patins.4'; s.veste.nando.blusa = 'baby.0'; s.armario.push('patins.4'); const t = importGame(exportGame(s))!; expect(t.veste.teo.pe).toBe(PADRAO.teo.pe); expect(t.veste.nando.blusa).toBe(PADRAO.nando.blusa); expect(t.armario).not.toContain('patins.4'); expect(existe('baby.0', 'blusa', 'nando')).toBe(false); });
  it('na mochila, cada camada troca sozinha, para um ou para o outro', () => {
    const m = new Mochila(g.player); S().armario.push('regata.2', 'chinelo.3', 'praia.1'); m.abre('roupas'); const pega = (id: string) => { const q = m.pecas().find((x) => x.roupa === id)!; m.aponta(q); return m.confirma(); }; expect(pega('regata.2')).toBe('fica'); expect(S().veste.teo).toEqual({ ...PADRAO.teo, blusa: 'regata.2' }); expect(veste()).toEqual(['teo.botina_c', 'teo.jeans', 'teo.regata']); expect(me().outfit).toEqual(cores(S().veste.teo)); expect(pega('chinelo.3')).toBe('fica'); expect(veste()[0]).toBe('teo.chinelo'); expect(pega('terno.0')).toBe('nao'); expect(m.pecas().some((q) => q.roupa === 'praia.1')).toBe(false);
    m.outro(); expect(pega('praia.1')).toBe('fica'); expect(S().veste.nando.calca).toBe('praia.1'); expect(g.guarda.filas.get(g.par!.p.slot)!.quer[1]).toBe('nando.praia');
  });
  it('as setas andam no cabide, sem pular de arara', () => { const m = new Mochila(g.player); m.abre('roupas'); const l = m.lin, n = m.pecas().filter((q) => q.lin === l).length; for (let i = 0; i < n; i++) { m.move(1, 0); expect(m.lin).toBe(l); } expect(m.atual!.uso).toBe(true); m.move(0, 1); expect(m.lin).toBe((l + 1) % 3); expect(m.atual!.uso).toBe(true); });
  it('o colete aparece no corpo e some quando se tira', () => { for (const c of Object.keys(COLETES) as Colete[]) { g.player.ganhaColete(c); expect(veste()).toContain(`teo.${c}_g`); } g.player.veste(''); expect(veste().length).toBe(3); expect(g.guarda.filas.get(g.par!.p.slot)!.quer.length).toBe(3); });
});

describe('as camisetas estampadas', () => {
  const estampas = [
    { blusa: 'camisa.8', id: 'aeroclube', nome: 'Aeroclube São Telmo' },
    { blusa: 'camisa.9', id: 'maresia', nome: 'Rádio Maresia' },
  ];
  const camada = (slot: number) => g.crowd.data[(slot * ROW + COLS + 2) * 4 + 3];

  it.each(estampas)('$nome alterna com a torcida e a camiseta lisa nos dois personagens', ({ blusa, id, nome }) => {
    const m = new Mochila(g.player), pinta = vi.spyOn(camisas, 'pinta');
    const troca = (aba: 'roupas' | 'torcidas', item: string) => {
      m.abre(aba); m.aponta(m.pecas().find((q) => q.id === 'r' + item)!);
      expect(m.confirma()).toBe('fica');
    };
    try {
      g.dir!.ganha([blusa]);
      expect(tom(blusa).nome[0]).toBe(nome);
      expect(LOCAIS.find((q) => q.id === id)?.base).toBe('#' + tom(blusa).c.toString(16));
      expect(camisas.camisa(id)).toBeUndefined();
      for (const [n, quem] of OS.entries()) {
        if (quem !== m.quem) m.outro();
        const p = quem === 'teo' ? me() : g.par!.p;
        troca('roupas', blusa);
        expect(m.atual!.uso).toBe(true);
        expect(S().veste[quem].blusa).toBe(blusa);
        expect(p.pecas[2]).toBe(quem + '.camisa');
        expect(p.camisa).toBe('');
        expect(camada(p.slot)).toBe(2 + n);
        expect(pinta).toHaveBeenLastCalledWith(n, id);
        troca('torcidas', 'fogoro');
        expect(pinta).toHaveBeenLastCalledWith(n, 'fogoro');
        expect(p.camisa).toBe('fogoro');
        expect(S().veste[quem].blusa).toBe(blusa);
        troca('torcidas', 'fogoro');
        expect(pinta).toHaveBeenLastCalledWith(n, id);
        expect(p.camisa).toBe('');
        troca('torcidas', 'fogoro');
        troca('roupas', blusa);
        expect(S().camisas[quem]).toBe('');
        expect(pinta).toHaveBeenLastCalledWith(n, id);
        troca('roupas', 'camisa.0');
        expect(camada(p.slot)).toBe(1);
      }
    } finally { pinta.mockRestore(); }
  });

  it('restaura as estampas individuais depois de salvar e carregar o casal', () => {
    const s = fresh();
    s.armario.push('camisa.8', 'camisa.9');
    s.veste.teo.blusa = 'camisa.8'; s.veste.nando.blusa = 'camisa.9';
    const salvo = importGame(exportGame(s))!;
    expect(salvo.armario).toEqual(expect.arrayContaining(['camisa.8', 'camisa.9']));
    expect(salvo.veste).toEqual(s.veste);
    expect(salvo.camisas).toEqual({ teo: '', nando: '' });
    g.dir!.load(salvo);
    expect(camada(me().slot)).toBe(2);
    expect(camada(g.par!.p.slot)).toBe(3);
  });
});

describe('a loja', () => {
  it('vende peça por peça, com a segunda cor mais barata, e prova antes de pagar', () => {
    const L = roupas(g, g.dir!); expect(L.abas!.length).toBe(4); const item = (n: string) => L.items(1).find((q) => q.name === MODELOS[n].nome)!; const antes = [...veste()]; item('xadrez').peek!(); expect(veste()[2]).toBe('teo.xadrez'); L.leave!(); expect(veste()).toEqual(antes); const i = item('xadrez'); expect(i.price).toBe(MODELOS.xadrez.preco); expect(i.tons!.length).toBe(4); i.buy(); expect(S().armario).toContain('xadrez.0'); expect(S().veste.teo.blusa).toBe('xadrez.0'); expect(item('xadrez').off?.[0]).toBe('Em uso'); item('xadrez').tinge!(2); expect(item('xadrez').tom).toBe(2); expect(item('xadrez').price).toBe(precoDe('xadrez.2', S().armario)); expect(item('xadrez').price).toBeLessThan(MODELOS.xadrez.preco * 0.6); item('xadrez').tinge!(-1); expect(item('xadrez').tom).toBe(3); item('xadrez').tinge!(0); expect(item('xadrez').off).toBeTruthy();
  });
  it('conjunto comprado serve nos dois, e o prêmio só aparece para quem ganhou', () => { const L = roupas(g, g.dir!), n = L.items(0).length; expect(n).toBe(OUTFITS.filter((o) => o.price >= 0).length); L.items(0)[2].buy(); expect(S().veste.teo).toEqual(conjunto(2, 'teo')); for (const id of doConjunto(2)) expect(S().armario).toContain(id); expect(tingidas('jaqueta', S().armario)).not.toContain(9); g.dir!.ganha(doConjunto(9)); expect(L.items(0).length).toBe(n + 1); expect(tingidas('jaqueta', S().armario)).toContain(9); });
  it('o colete é provado no balcão da loja de armas', () => { const L = armas(g), i = L.items(2).find((q) => q.name === COLETES.pesado.name)!; i.peek!(); expect(veste()).toContain('teo.pesado_g'); L.leave!(); expect(veste().length).toBe(3); });
  it('a polícia procura pela roupa: peça nova, descrição nova', () => { const p = g.police as unknown as { desc(): string }, a = p.desc(); g.dir!.ganha(['regata.0']); S().veste.teo.blusa = 'regata.0'; g.dir!.arruma(); expect(p.desc()).not.toBe(a); });
});
