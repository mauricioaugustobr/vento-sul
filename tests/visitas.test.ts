// The visit counter: only on the official address, never against somebody's will, and people in Europe are asked first.
import { describe, expect, it } from 'vitest';
import { guardaFonte, setLang, tr } from '../src/core/i18n.ts';
import { CONTA, quando, rotulo, visitas } from '../src/core/visitas.ts';

describe('visit counter', () => {
  const H = 'jogo.exemplo', G = 'G-ABC1234567';
  it('stays silent without an id and on every other address', () => { expect(quando('', H, H, 'sim', 'America/Sao_Paulo')).toBe('nunca'); expect(quando('UA-1234', H, H, 'sim', 'America/Sao_Paulo')).toBe('nunca'); for (const a of ['localhost', '127.0.0.1', 'copia.github.io']) expect(quando(G, H, a, 'sim', 'America/Sao_Paulo')).toBe('nunca'); });
  it('counts in Brazil unless refused', () => { expect(quando(G, H, H, null, 'America/Sao_Paulo')).toBe('agora'); expect(quando(G, H, H, 'sim', 'America/Manaus')).toBe('agora'); expect(quando(G, H, H, 'nao', 'America/Sao_Paulo')).toBe('nunca'); });
  it('waits for a yes in Europe', () => { for (const f of ['Europe/Lisbon', 'Europe/Berlin', 'Atlantic/Madeira', 'Asia/Nicosia']) { expect(quando(G, H, H, null, f)).toBe('espera'); expect(quando(G, H, H, 'sim', f)).toBe('agora'); expect(quando(G, H, H, 'nao', f)).toBe('nunca'); } });
  it('gives a button one name, whatever the language, and leaves prices and counts out', async () => { guardaFonte(); await setLang('en'); const s = tr(['Novo jogo', 'New game', 'Nueva partida']); expect(s).toBe('New game'); expect(rotulo(s)).toBe('Novo jogo'); await setLang('pt'); expect(rotulo('  Comprar\n R$ 1.250,00 ')).toBe('Comprar #'); expect(rotulo('Missão 6 de 10')).toBe('Missão # de #'); expect(rotulo('x'.repeat(200)).length).toBe(60); });
  it('notes nothing where it may not count', () => { expect(visitas.tem).toBe(false); expect(() => visitas.anota('missao_fim', { missao: 'm1' })).not.toThrow(); });
  it('has either no id or a proper one', () => { expect(CONTA.id === '' || /^G-[A-Z0-9]{4,}$/.test(CONTA.id)).toBe(true); expect(CONTA.host).toBe('mauricioaugustobr.github.io'); });
});
