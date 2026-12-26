import { describe, expect, it, vi } from 'vitest';
import { Fala } from '../src/actors/fala.ts';
import { Person } from '../src/actors/person.ts';
import { Audio } from '../src/core/audio.ts';
import { Papo } from '../src/game/papo.ts';
import type { Game } from '../src/game/game.ts';

function gravacao() {
  const sampleRate = 24000, x = new Float32Array(sampleRate);
  for (let i = 0; i < x.length; i++) {
    const t = i / sampleRate;
    if ((t >= 0.09 && t < 0.32) || (t >= 0.56 && t < 0.91)) x[i] = 0.2 * Math.sin(t * 880);
  }
  return { sampleRate, duration: 1, getChannelData: () => x } as unknown as AudioBuffer;
}
function pessoa() {
  return Object.assign(Object.create(Person.prototype) as Person, { fala: null, an: { boca: null }, age: 0, slot: -1, frozen: false, held: () => {} }) as unknown as Person;
}
describe('Relógio dos lábios', () => {
  it('espera a decodificação, respeita o início, a pausa interna e o fim mesmo com dt irregular', () => {
    const f = new Fala('Ah, ah!', 4), c = { currentTime: 4 };
    f.aguardar(1.2); f.avancar(0.16);
    expect(f.boca.abertura).toBe(0);
    f.gravacao(gravacao(), c, 4.1, 0.95);
    const abrir = (s: number) => { c.currentTime = 4.1 + s / 0.95; f.avancar(0.075); return f.boca.abertura; };
    expect(abrir(0.01)).toBe(0);
    expect(abrir(0.20)).toBeGreaterThan(0.55);
    const a = f.boca.abertura;
    f.avancar(0.5); expect(f.boca.abertura).toBe(a);
    expect(abrir(0.46)).toBe(0);
    expect(abrir(0.73)).toBeGreaterThan(0.55);
    expect(abrir(0.99)).toBe(0);
    expect(abrir(1.01)).toBe(0); expect(f.ativa).toBe(false);
  });
  it('não inventa fala em gravações silenciosas', () => {
    const f = new Fala('Olá!', 1), c = { currentTime: 0 };
    const b = gravacao(); b.getChannelData(0).fill(0); f.gravacao(b, c, 0);
    for (let i = 0; i < 29; i++) {
      c.currentTime += 1/30; f.avancar(1/30);
      expect(f.boca).toEqual({ abertura: 0, largura: 0, labio: 0, bico: 0 });
    }
  });
  it('acompanha marcas de palavra e descarta callbacks do aparelho após interrupção', () => {
    const f = new Fala('A uva', 2);
    f.aguardar(1.2); f.palavra(2); f.avancar(0.21);
    expect(f.boca.bico).toBeGreaterThan(0.55);
    f.parar(); f.palavra(0);
    expect(f.avancar(0.12)).toBe(0); expect(f.boca.abertura).toBe(0);
  });
  it('usa o texto quando falta som e não recomeça a fala após reaparecer', () => {
    const p = pessoa(); p.say(1, 'Ah');
    p.tick(0.4); expect(p.an.boca?.abertura).toBeGreaterThan(0.6);
    p.tick(0.61); expect(p.an.boca).toBeNull(); expect(p.talkT).toBe(0);
  });
  it('mantém a pessoa de cada fala enfileirada mesmo quando duas usam o mesmo papel', () => {
    const a = pessoa(), b = pessoa();
    const g = { player: { me: pessoa() } } as Game;
    const papo = new Papo(g);
    papo.say([['povo', 'Oi!', 'Hey!', '¡Hola!']], { povo: a });
    papo.say([['povo', 'Bom dia!', 'Good morning!', '¡Buenos días!']], { povo: b });
    papo.update(0.01);
    expect(a.fala?.ativa).toBe(true); expect(b.fala).toBeNull();
    a.tick(3); papo.update(3); papo.update(0.01);
    expect(a.fala).toBeNull(); expect(b.fala?.ativa).toBe(true);
    papo.hush(); b.tick(0.04);
    expect(b.talkT).toBe(0);
  });
  it('respeita a voz do aparelho e ignora eventos atrasados da frase anterior', () => {
    const synth = { getVoices: () => [{ lang: 'pt-BR', name: 'voz', localService: true }], speak: vi.fn(), cancel: vi.fn() };
    vi.stubGlobal('speechSynthesis', synth);
    vi.stubGlobal('SpeechSynthesisUtterance', class {});
    try {
      const a = new Audio({ set: { speech: 'aparelho', voice: 1, master: 1 } } as Game);
      const p = pessoa();
      p.say(2, 'A uva'); a.speak('teo', 'A uva', p, 2);
      const u = synth.speak.mock.calls[0][0];
      p.tick(0.1); expect(p.an.boca?.abertura).toBe(0);
      u.onstart(); u.onboundary({ charIndex: 2, name: 'word' });
      p.tick(0.21); expect(p.an.boca?.bico).toBeGreaterThan(0.55);
      p.say(1, 'Ah'); a.speak('teo', 'Ah', p, 1);
      const v = synth.speak.mock.calls[1][0];
      v.onstart(); u.onend(); u.onboundary({ charIndex: 2, name: 'word' });
      p.tick(0.4); expect(p.an.boca?.abertura).toBeGreaterThan(0.6);
      v.onend(); p.tick(0.02); expect(p.an.boca).toBeNull();
    } finally { vi.unstubAllGlobals(); }
  });
  it('não anima quem ouve ao trocar para a voz no telefone ou pular a cena durante o carregamento', async () => {
    const a = new Audio({ set: { speech: 'dublagem' } } as Game);
    Object.assign(a, { ctx: { state: 'running', currentTime: 0 } });
    const b = gravacao();
    vi.spyOn(a.dub, 'clip').mockResolvedValue(b);
    const play = vi.fn(); Object.assign(a, { utter: play });
    const p = pessoa();
    p.say(2, 'Oi!'); a.speak('teo', 'Oi!', p, 2);
    a.speak('zefa', 'Alô?', null, 2);
    await Promise.resolve();
    expect(play).toHaveBeenCalledTimes(1); expect(play).toHaveBeenCalledWith(b, null, 0.95);
    p.tick(0.04); expect(p.an.boca).toBeNull();
    p.say(2, 'Oi!'); a.speak('teo', 'Oi!', p, 2); a.hush();
    await Promise.resolve(); p.tick(0.04);
    expect(play).toHaveBeenCalledTimes(1); expect(p.talkT).toBe(0);
  });
});
