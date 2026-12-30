// Every language has every text, and every spoken line has its recording in Portuguese.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { LANGS } from '../src/core/i18n.ts';
import { collect } from '../tools/i18n/extract.mjs';
import { check, langs } from '../tools/i18n/dicionarios.mjs';
import { lines } from '../tools/voz/linhas.mjs';

const inline = ['pt', 'en', 'es'], PUB = fileURLToPath(new URL('../public/', import.meta.url));

describe('languages', () => {
  it('offers a file for each language that is not in the source', () => { expect(Object.keys(LANGS).filter((l) => !inline.includes(l)).sort()).toEqual([...langs()].sort()); });
  it.each(langs())('%s has every text and keeps the {placeholders}', (l) => { expect(check(l)).toEqual([]); });
  it('keeps the placeholders in English and Spanish too', () => {
    const holes = (s: string) => (s.match(/\{[A-Za-z+-]+\}/g) ?? []).sort().join(' ');
    expect(collect().texts.filter((q: { t: string[] }) => q.t.some((s) => holes(s) !== holes(q.t[0]))).map((q: { t: string[] }) => q.t[0])).toEqual([]);
  });
  // The same words can be a button in two places; one translation has to serve both. A new entry here deserves a second look.
  it('gives a Portuguese text one meaning', () => { expect([...new Set(collect().clash.map((q) => (q as string[])[0]))].sort()).toEqual(['Jogo salvo', 'Ligar', 'Pausa', 'Vento Sul']); });
  it('hides no text from translation in a template string', () => { expect(collect().loose.filter((q) => !q.includes('q.prato'))).toEqual([]); });
});

describe('voices', () => {
  const ix = JSON.parse(readFileSync(PUB + 'vozes/index.json', 'utf8')) as { packs: string[]; l: Record<string, [number, number, number, number]> };
  it('has a recording for every spoken line except the subtitle-only line in Candangópolis', () => {
    const missing = lines.filter((q: { k: string }) => !ix.l[q.k]);
    expect(missing).toEqual([expect.objectContaining({ k: 'hr5sue', who: 'brito', pack: 'c_candangopolis', aguarda: true })]);
  });
  it('has every pack whole', () => { ix.packs.forEach((p, i) => { expect(existsSync(PUB + 'vozes/' + p)).toBe(true); const end = Math.max(...Object.values(ix.l).filter((q) => q[0] === i).map((q) => q[1] + q[2])); expect(end).toBeLessThanOrEqual(statSync(PUB + 'vozes/' + p).size); }); });
});
