// Each track has one source and one MP3. Mission tracks loop inside the file.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import { SCORE, STATIONS, stationsWith, type RegionalSong } from '../src/audio/stations.ts';
import REGIONAL from '../src/audio/regionais.json' with { type: 'json' };
import LOOPS from '../src/audio/loops.json' with { type: 'json' };
import LIVRO from '../tools/audio/musicas.json' with { type: 'json' };
import SOUND from '../tools/audio/sound.json' with { type: 'json' };
type Livro = Record<string, { bpm: number; estilo: string[]; loop?: boolean; partes: { t: string; s: number; e: string[]; l: string }[] }>;
const L = LIVRO as Livro, dir = 'public/audio/', radio = STATIONS.flatMap((s) => s.songs), all = [...radio.map((s) => s.file), ...SCORE];
const regional: RegionalSong[] = REGIONAL;
/** Length of an MP3, frame by frame. */
function secs(f: string): number {
  const b = readFileSync(f), R = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]; let i = 0, n = 0, rate = 44100;
  if (b.toString('latin1', 0, 3) === 'ID3') i = 10 + ((b[6] & 127) << 21 | (b[7] & 127) << 14 | (b[8] & 127) << 7 | (b[9] & 127));
  while (i + 4 < b.length) { if (b[i] !== 255 || (b[i + 1] & 0xfe) !== 0xfa) { i++; continue; } const k = R[b[i + 2] >> 4], r = [44100, 48000, 32000][(b[i + 2] >> 2) & 3]; if (!k || !r) { i++; continue; } rate = r; n++; i += Math.floor(144000 * k / r) + ((b[i + 2] >> 1) & 1); }
  return n * 1152 / rate;
}
test('cada música tem gravação, e nenhuma sobra', () => {
  expect(STATIONS).toHaveLength(6); expect(new Set(all).size).toBe(all.length); for (const n of all) { expect(existsSync(`${dir}${n}.mp3`), n).toBe(true); const s = secs(`${dir}${n}.mp3`); expect(s, n).toBeGreaterThan(40); expect(s, n).toBeLessThan(110); }
  expect(readdirSync(dir).filter((f) => f.endsWith('.mp3')).sort()).toEqual(all.map((n) => n + '.mp3').sort());
});
test('as trilhas de missão recomeçam dentro da gravação', () => {
  expect(Object.keys(LOOPS).sort()).toEqual([...SCORE].sort()); for (const [n, [a, z]] of Object.entries(LOOPS as unknown as Record<string, [number, number]>)) { expect(z - a, n).toBeGreaterThan(30); expect(a, n).toBeGreaterThan(0.2); expect(z, n).toBeLessThan(secs(`${dir}${n}.mp3`)); }
});
test('cada faixa tem uma única origem e os instrumentais do Sound ficam fora do gerador da ElevenLabs', () => {
  expect([...Object.keys(L), ...Object.keys(SOUND), ...regional.map((r) => r.file)].sort()).toEqual([...all].sort());
  expect(Object.keys(L)).toHaveLength(19);
  expect(Object.keys(SOUND)).toEqual(expect.arrayContaining(['maresia3', 'batida3', 'sertao3']));
  for (const [file, track] of Object.entries(SOUND)) {
    expect(STATIONS.find((s) => s.id === track.radio)?.songs.map((s) => s.file), file).toContain(file);
    expect(track.instrumental, file).toBe(true);
    expect(track.bpm, file).toBeGreaterThan(0);
  }
});
test('as faixas locais mantêm sua origem e as de abrangência regional ficam sem UF', () => {
  const base = stationsWith([]).flatMap((s) => s.songs);
  expect(Object.fromEntries(base.filter((s) => s.uf).map((s) => [s.file, s.uf]))).toEqual({
    maresia1: 'RJ', maresia2: 'RJ', maresia3: 'RJ', batida1: 'RJ', batida2: 'PA', batida3: 'RJ',
    dub1: 'MA', dub2: 'PE', festa1: 'PE', festa2: 'BA', festa3: 'PA', estrada2: 'RS',
  });
  expect(base.filter((s) => !s.uf).map((s) => s.file)).toEqual(['sertao1', 'sertao2', 'sertao3', 'estrada1']);
});
test('os lotes preservam a ordem das emissoras e entram depois das faixas anteriores', () => {
  const base = stationsWith([]);
  expect(base.map((s) => s.id)).toEqual(['maresia', 'batida', 'sertao', 'dub', 'folia', 'estrada']);
  const sample = { title: 'Teste', by: 'Teste', uf: 'DF', estilo: 'Instrumental', bpm: 100, duracaoAlvo: 70 };
  const lot = stationsWith([{ ...sample, file: 'a', radio: 'dub' }, { ...sample, file: 'b', radio: 'maresia' }, { ...sample, file: 'c', radio: 'dub' }]);
  expect(lot.map((s) => s.id)).toEqual(base.map((s) => s.id));
  expect(lot[3].songs.map((s) => s.file)).toEqual(['dub1', 'dub2', 'a', 'c']);
  expect(lot[0].songs.at(-1)).toEqual({ file: 'b', title: 'Teste', by: 'Teste', uf: 'DF' });
  expect(stationsWith([])).toEqual(base);
});
test('cada gravação regional aprovada tem UF, ficha musical e emissora', () => {
  const ufs = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
  for (const uf of ufs) {
    const songs = radio.filter((s) => s.uf === uf);
    expect(new Set(songs.map((s) => s.file)).size, uf).toBeGreaterThanOrEqual(3);
    expect(new Set(songs.map((s) => s.title)).size, uf).toBeGreaterThanOrEqual(3);
  }
  for (const r of regional) {
    expect(ufs, r.file).toContain(r.uf);
    expect(r.file).toMatch(/^[a-z0-9_-]+$/);
    for (const field of [r.title, r.by, r.estilo]) expect(field.trim(), r.file).not.toBe('');
    expect(r.bpm, r.file).toBeGreaterThan(0);
    expect(r.duracaoAlvo, r.file).toBeGreaterThan(0);
    expect(STATIONS.find((s) => s.id === r.radio)?.songs, r.file).toContainEqual({ file: r.file, title: r.title, by: r.by, uf: r.uf });
  }
});
test('o livro da ElevenLabs mantém letras nas cantadas e nenhuma nas trilhas', () => {
  let cantadas = 0;
  for (const [n, m] of Object.entries(L)) { expect(m.partes.length, n).toBeGreaterThan(3); for (const p of m.partes) { expect(p.s, n).toBeGreaterThanOrEqual(3); if (['Verse', 'Chorus', 'Pre-Chorus'].includes(p.t)) expect(p.l.length, n).toBeGreaterThan(20); } if (m.partes.some((p) => p.l)) { cantadas++; expect(m.loop, n).toBeFalsy(); } }
  expect(cantadas).toBe(10);
});
test('a licença das gravações acompanha a pasta', () => { const t = readFileSync(dir + 'LICENCA.txt', 'utf8'); expect(t).toContain('NÃO estão sob a licença MIT'); expect(t).toContain('elevenlabs.io/music-terms'); expect(t).toContain('Sound'); expect(t).toContain('src/audio/regionais.json'); for (const file of Object.keys(SOUND)) expect(t).toContain(`${file}.mp3`); });
