import { afterEach, describe, expect, it, vi } from 'vitest';
import { Person } from '../src/actors/person.ts';
import { Dub, key } from '../src/audio/dub.ts';
import { Audio } from '../src/core/audio.ts';
import type { Game } from '../src/game/game.ts';
import { Papo } from '../src/game/papo.ts';

afterEach(() => vi.unstubAllGlobals());

const index = () => Response.json({ packs: ['ato1.bin'], l: { [key('teo', 'Oi!')]: [0, 1, 2, 2050] } });
const pack = () => new Response(Uint8Array.of(1, 2, 3, 4));
const sample = { duration: 2.05, sampleRate: 1000, getChannelData: () => new Float32Array(2050) } as unknown as AudioBuffer;

describe('Pacotes de dublagem', () => {
  it('busca o capítulo e a primeira fala mesmo se a cena começar antes do índice', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(index()).mockResolvedValueOnce(pack());
    vi.stubGlobal('fetch', fetch);
    const d = new Dub(), decodeAudioData = vi.fn().mockResolvedValue(sample);
    const ctx = { decodeAudioData } as unknown as AudioContext;
    void d.load();
    d.prepare('ato1'); d.prepare('ato1');
    const a = d.clip(ctx, 'teo', 'Oi!'), b = d.clip(ctx, 'teo', 'Oi!');
    expect(await a).toBe(sample); expect(await b).toBe(sample);
    expect(fetch.mock.calls.map(c => c[0])).toEqual(['./vozes/index.json', './vozes/ato1.bin']);
    expect(d.secs('teo', 'Oi!')).toBe(2.05);
    expect(decodeAudioData).toHaveBeenCalledExactlyOnceWith(Uint8Array.of(2, 3).buffer);
  });

  it('repete o download após falhas de índice, HTTP, conexão, pacote incompleto e decodificação', async () => {
    const fetch = vi.fn().mockRejectedValueOnce(Error('offline')).mockResolvedValueOnce(index())
      .mockResolvedValueOnce(new Response(null, { status: 503 })).mockRejectedValueOnce(Error('offline'))
      .mockResolvedValueOnce(new Response(Uint8Array.of(1))).mockResolvedValueOnce(pack()).mockResolvedValueOnce(pack());
    vi.stubGlobal('fetch', fetch);
    const d = new Dub(), decodeAudioData = vi.fn().mockRejectedValueOnce(Error('MP3')).mockResolvedValue(sample);
    const clip = () => d.clip({ decodeAudioData } as unknown as AudioContext, 'teo', 'Oi!');
    for (let i = 0; i < 5; i++) expect(await clip()).toBeNull();
    expect(await clip()).toBe(sample);
    expect(await clip()).toBe(sample);
    expect(fetch).toHaveBeenCalledTimes(7);
    expect(decodeAudioData).toHaveBeenCalledTimes(2);
  });
});

function scene() {
  const actor = (id: string) => Object.assign(Object.create(Person.prototype) as Person,
    { id, headPos: () => ({ x: 0, y: 0, z: 0 }) });
  const teo = actor('teo'), nando = actor('nando');
  const game = { time: 0, player: { me: teo }, par: { id: 'nando', p: nando }, cam: {},
    set: { speech: 'dublagem', voice: 1, master: 1 } } as Game;
  const audio = game.audio = new Audio(game);
  const sources: AudioBufferSourceNode[] = [];
  const ctx = {
    state: 'running', currentTime: 0,
    createBufferSource: () => {
      const s = { connect() {}, start: vi.fn(), stop() {} } as unknown as AudioBufferSourceNode;
      sources.push(s); return s;
    },
    createGain: () => ({ connect() {}, gain: { setTargetAtTime() {} } }),
    createStereoPanner: () => ({ pan: {}, connect() {}, disconnect() {} }),
  };
  audio.ctx = ctx as unknown as AudioContext;
  const play = vi.spyOn(audio.dub, 'clip').mockResolvedValue(sample);
  return { audio, game, teo, nando, ctx, sources, play };
}

describe('Falas da Téo e do Nando', () => {
  it('espera a gravação atrasada acabar antes da resposta, mesmo após o tempo da legenda', async () => {
    const { audio, game, ctx, sources, play, teo, nando } = scene();
    const papo = new Papo(game);
    let release!: (b: AudioBuffer) => void;
    play.mockReturnValueOnce(new Promise(resolve => { release = resolve; }));
    papo.say([['teo', 'Oi!', 'Hi!', '¡Hola!'], ['nando', 'Olá!', 'Hello!', '¡Hola!']]);
    papo.update(0.01);
    ctx.currentTime = game.time = 1.8;
    papo.update(1.8); papo.update(0.01);
    expect(play).toHaveBeenCalledTimes(1);
    release(sample); await Promise.resolve();
    expect(sources[0].start).toHaveBeenCalledWith(1.8);
    expect(teo.fala?.ativa).toBe(true);
    papo.update(0.01);
    expect(audio.dialoguePlaying('teo', 'Oi!')).toBe(true);
    expect(play).toHaveBeenCalledTimes(1);
    ctx.currentTime = game.time = 3.85;
    sources[0].onended!(new Event('ended'));
    papo.update(0.01); await Promise.resolve();
    expect(sources[1].start).toHaveBeenCalledWith(3.85);
    expect(teo.fala?.ativa).toBe(false); expect(nando.fala?.ativa).toBe(true);
    papo.hush();
    expect(audio.dialoguePlaying('nando', 'Olá!')).toBe(false);
  });

  it('recupera a fala atual ao desbloquear o áudio, sem soltar uma cena pulada', async () => {
    const { audio, game, teo, nando, sources } = scene();
    const ctx = audio.ctx; audio.ctx = null;
    teo.say(2, 'Oi!'); audio.speak('teo', 'Oi!', teo, 2);
    audio.hush();
    nando.say(2, 'Olá!'); audio.speak('nando', 'Olá!', nando, 2);
    game.time = 0.2; audio.ctx = ctx;
    audio.unlock(); audio.unlock(); await Promise.resolve();
    expect(sources).toHaveLength(1);
    expect(audio.dialoguePlaying('nando', 'Olá!')).toBe(true);
  });

  it('não bloqueia a missão sem rede nem toca a fala quando o pacote chega tarde demais', async () => {
    const { audio, game, play, teo, sources } = scene();
    let release!: (b: AudioBuffer) => void;
    play.mockReturnValueOnce(new Promise(resolve => { release = resolve; }));
    teo.say(2, 'Oi!'); audio.speak('teo', 'Oi!', teo, 2);
    game.time = 5;
    expect(audio.dialoguePlaying('teo', 'Oi!')).toBe(false);
    release(sample); await Promise.resolve();
    expect(sources).toHaveLength(0);
  });

  it('usa a gravação se faltar voz em português no aparelho e respeita Só legenda', async () => {
    const { game, audio, teo, nando, sources } = scene();
    vi.stubGlobal('speechSynthesis', { getVoices: () => [{ lang: 'en-US' }] });
    game.set.speech = 'aparelho';
    teo.say(2, 'Oi!'); audio.speak('teo', 'Oi!', teo, 2);
    await Promise.resolve();
    expect(sources).toHaveLength(1);
    game.set.speech = 'nenhuma';
    nando.say(2, 'Olá!'); audio.speak('nando', 'Olá!', nando, 2);
    await Promise.resolve();
    expect(sources).toHaveLength(1);
    expect(audio.dialoguePlaying('nando', 'Olá!')).toBe(false);
  });

  it('recupera do erro de voz indisponível sem repetir uma fala que já começou', async () => {
    const { game, audio, teo, nando, sources } = scene();
    const synth = { getVoices: () => [{ lang: 'pt-BR', name: 'voz' }], speak: vi.fn(), cancel: vi.fn() };
    vi.stubGlobal('speechSynthesis', synth);
    vi.stubGlobal('SpeechSynthesisUtterance', class {});
    game.set.speech = 'aparelho';
    teo.say(2, 'Oi!'); audio.speak('teo', 'Oi!', teo, 2);
    synth.speak.mock.calls[0][0].onerror({ error: 'voice-unavailable' });
    await Promise.resolve();
    expect(sources).toHaveLength(1);
    nando.say(2, 'Olá!'); audio.speak('nando', 'Olá!', nando, 2);
    const u = synth.speak.mock.calls[1][0];
    u.onstart(); u.onerror({ error: 'network' });
    await Promise.resolve();
    expect(sources).toHaveLength(1);
  });
});
