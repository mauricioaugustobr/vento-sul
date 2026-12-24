// The songs: every name the game plays has a recording, words of its own, and the mission tracks loop inside the file.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import { SCORE, STATIONS } from '../src/audio/stations.ts';
import LOOPS from '../src/audio/loops.json' with { type: 'json' };
import LIVRO from '../tools/audio/musicas.json' with { type: 'json' };
type Livro = Record<string, { bpm: number; estilo: string[]; loop?: boolean; partes: { t: string; s: number; e: string[]; l: string }[] }>;
const L = LIVRO as Livro, dir = 'public/audio/', radio = STATIONS.flatMap((s) => s.songs), all = [...radio.map((s) => s.file), ...SCORE];
/** Length of an MP3, frame by frame. */
function secs(f: string): number {
  const b = readFileSync(f), R = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]; let i = 0, n = 0, rate = 44100;
  if (b.toString('latin1', 0, 3) === 'ID3') i = 10 + ((b[6] & 127) << 21 | (b[7] & 127) << 14 | (b[8] & 127) << 7 | (b[9] & 127));
  while (i + 4 < b.length) { if (b[i] !== 255 || (b[i + 1] & 0xfe) !== 0xfa) { i++; continue; } const k = R[b[i + 2] >> 4], r = [44100, 48000, 32000][(b[i + 2] >> 2) & 3]; if (!k || !r) { i++; continue; } rate = r; n++; i += Math.floor(144000 * k / r) + ((b[i + 2] >> 1) & 1); }
  return n * 1152 / rate;
}
test('cada música tem gravação, e nenhuma sobra', () => {
  expect(new Set(all).size).toBe(19); for (const n of all) { expect(existsSync(`${dir}${n}.mp3`), n).toBe(true); const s = secs(`${dir}${n}.mp3`); expect(s, n).toBeGreaterThan(40); expect(s, n).toBeLessThan(110); }
  expect(readdirSync(dir).filter((f) => f.endsWith('.mp3')).sort()).toEqual(all.map((n) => n + '.mp3').sort());
});
test('as trilhas de missão recomeçam dentro da gravação', () => {
  expect(Object.keys(LOOPS).sort()).toEqual([...SCORE].sort()); for (const [n, [a, z]] of Object.entries(LOOPS as unknown as Record<string, [number, number]>)) { expect(z - a, n).toBeGreaterThan(30); expect(a, n).toBeGreaterThan(0.2); expect(z, n).toBeLessThan(secs(`${dir}${n}.mp3`)); }
});
test('o livro de letras tem tudo: letra nas cantadas, nada nas trilhas', () => {
  expect(Object.keys(L).sort()).toEqual([...all].sort()); let cantadas = 0;
  for (const [n, m] of Object.entries(L)) { expect(m.partes.length, n).toBeGreaterThan(3); for (const p of m.partes) { expect(p.s, n).toBeGreaterThanOrEqual(3); if (['Verse', 'Chorus', 'Pre-Chorus'].includes(p.t)) expect(p.l.length, n).toBeGreaterThan(20); } if (m.partes.some((p) => p.l)) { cantadas++; expect(m.loop, n).toBeFalsy(); } }
  expect(cantadas).toBe(10);
});
test('a licença das gravações acompanha a pasta', () => { const t = readFileSync(dir + 'LICENCA.txt', 'utf8'); expect(t).toContain('NÃO estão sob a licença MIT'); expect(t).toContain('elevenlabs.io/music-terms'); });
