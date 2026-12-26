// The dictionaries of the languages kept in public/i18n.
//   node tools/i18n/dicionarios.mjs                  checks every language: missing texts, leftovers, lost {placeholders}
//   node tools/i18n/dicionarios.mjs --novo xx        writes public/i18n/xx.json with the English text to be translated in place
//   node tools/i18n/dicionarios.mjs --lista          prints the texts to translate, ten per block
//   node tools/i18n/dicionarios.mjs --junta xx f.txt adds a list translated in the same order (blocks of ten under a line "@number")
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'; import { collect } from './extract.mjs';
import { fileURLToPath } from 'node:url';
const DIR = fileURLToPath(new URL('../../public/i18n/', import.meta.url)); export const need = () => collect().texts.filter((q) => !(q.t[0] === q.t[1] && q.t[1] === q.t[2]));
const holes = (s) => (s.match(/\{[A-Za-z+-]+\}/g) ?? []).sort().join(' '); const read = (l) => JSON.parse(readFileSync(DIR + l + '.json', 'utf8')), save = (l, d) => writeFileSync(DIR + l + '.json', '{\n' + Object.entries(d).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
export function check(l) { const d = read(l), L = need(), out = []; const keys = new Set(L.map((q) => q.t[0])); for (const q of L) { const v = d[q.t[0]]; if (!v) out.push(`missing: ${q.t[0]}`); else if (holes(v) !== holes(q.t[0])) out.push(`placeholders: ${q.t[0]} => ${v}`); } for (const k in d) if (!keys.has(k)) out.push(`leftover: ${k}`); return out; }
export const langs = () => existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : [];
if (process.argv[1]?.endsWith('dicionarios.mjs')) {
  const [, , cmd, l, file] = process.argv; if (cmd === '--lista') need().forEach((q, i) => { if (i % 10 === 0) console.log('@' + i); console.log(q.t[0].replaceAll('\n', '\\n')); });
  else if (cmd === '--novo') save(l, Object.fromEntries(need().map((q) => [q.t[0], q.t[1]])));
  else if (cmd === '--junta') {
    const L = need(), d = existsSync(DIR + l + '.json') ? read(l) : {}; let at = 0, n = 0, bad = 0; const by = new Map(); for (const s of readFileSync(file, 'utf8').split('\n')) { if (/^@\d+$/.test(s)) { at = +s.slice(1); by.set(at, []); } else if (s.trim()) by.get(at)?.push(s.trim().replaceAll('\\n', '\n')); }
    for (const [k, v] of by) { const w = Math.min(10, L.length - k); if (v.length !== w) { console.log(`block @${k}: ${v.length} lines, expected ${w}`); bad++; continue; } v.forEach((s, i) => { d[L[k + i].t[0]] = s; n++; }); } const o = {}; for (const q of L) if (d[q.t[0]]) o[q.t[0]] = d[q.t[0]]; save(l, o); console.log(l, n, 'texts read,', bad, 'blocks refused,', Object.keys(o).length, 'of', L.length);
  } else { let bad = 0; for (const q of langs()) { const p = check(q); bad += p.length; console.log(q, p.length ? p.length + ' problems' : 'complete'); for (const s of p.slice(0, l ? 400 : 6)) console.log('   ' + s); } process.exitCode = bad ? 1 : 0; }
}
