// The visit counter: only on the official address, never against somebody's will, and people in Europe are asked first.
import { describe, expect, it } from 'vitest';
import { CONTA, quando } from '../src/core/visitas.ts';

describe('visit counter', () => {
  const H = 'jogo.exemplo', G = 'G-ABC1234567';
  it('stays silent without an id and on every other address', () => { expect(quando('', H, H, 'sim', 'America/Sao_Paulo')).toBe('nunca'); expect(quando('UA-1234', H, H, 'sim', 'America/Sao_Paulo')).toBe('nunca'); for (const a of ['localhost', '127.0.0.1', 'copia.github.io']) expect(quando(G, H, a, 'sim', 'America/Sao_Paulo')).toBe('nunca'); });
  it('counts in Brazil unless refused', () => { expect(quando(G, H, H, null, 'America/Sao_Paulo')).toBe('agora'); expect(quando(G, H, H, 'sim', 'America/Manaus')).toBe('agora'); expect(quando(G, H, H, 'nao', 'America/Sao_Paulo')).toBe('nunca'); });
  it('waits for a yes in Europe', () => { for (const f of ['Europe/Lisbon', 'Europe/Berlin', 'Atlantic/Madeira', 'Asia/Nicosia']) { expect(quando(G, H, H, null, f)).toBe('espera'); expect(quando(G, H, H, 'sim', f)).toBe('agora'); expect(quando(G, H, H, 'nao', f)).toBe('nunca'); } });
  it('has either no id or a proper one', () => { expect(CONTA.id === '' || /^G-[A-Z0-9]{4,}$/.test(CONTA.id)).toBe(true); expect(CONTA.host).toBe('mauricioaugustobr.github.io'); });
});
