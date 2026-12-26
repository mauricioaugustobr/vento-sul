// Collects every text of the game from the source: node tools/i18n/extract.mjs [--lines|--texts]   → JSON on stdout
import { readFileSync, readdirSync, statSync } from 'node:fs'; import { join } from 'node:path';
import { ORDEM, RUA } from '../../src/actors/falas.ts';
import { fileURLToPath } from 'node:url';
const SRC = fileURLToPath(new URL('../../src/', import.meta.url)); const files = []; const walk = (d) => { for (const f of readdirSync(d).sort()) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.ts')) files.push(p); } }; walk(SRC);
/** Triples that are not texts. */
const SKIP = /^(gfx\/|core\/input\.ts:8$|actors\/falas)/;
/** Reads a string literal at i; returns [value, next index]. */
function lit(s, i) { const q = s[i]; if (q !== "'" && q !== '"' && q !== '`') return null; let o = '', j = i + 1; for (; j < s.length && s[j] !== q; j++) { if (s[j] === '\\') { j++; const c = s[j]; if (c === 'n') o += '\n'; else if (c === 'u') { o += String.fromCharCode(parseInt(s.slice(j + 1, j + 5), 16)); j += 4; } else o += c; } else { if (q === '`' && s[j] === '$' && s[j + 1] === '{') return null; if (s[j] === '\n' && q !== '`') return null; o += s[j]; } } return [o, j + 1]; }
const ws = (s, i) => { while (/\s/.test(s[i])) i++; return i; };
const cast = new Set([...readFileSync(SRC + 'story/cast.ts', 'utf8').matchAll(/(?:^|[ {,])([a-z_]+): \{ name:/gm)].map((m) => m[1]));
/** texts = every triple once, with where it stands; lines = spoken lines of the story; loose = template strings that look like texts and escape translation. */
export function collect() {
  const texts = new Map(), lines = [], loose = [], clash = []; const put = (t, at, who) => { const o = texts.get(t[0]); if (!o) texts.set(t[0], { t, at, ...(who ? { who } : {}) }); else if (o.t[1] !== t[1] && o.t[1].toLowerCase() !== t[1].toLowerCase()) clash.push([t[0], o.t[1], t[1], o.at, at]); };
  for (const f of files) {
    const s = readFileSync(f, 'utf8'), rel = f.slice(SRC.length).replaceAll('\\', '/'); let ln = 1; for (const m of s.matchAll(/(?:\bT\(|\[)\s*`[^`]*\$\{[^`]*`\s*,\s*`[^`]*[a-zà-ú]{3,}[^`]*`/g)) loose.push(`${rel}: ${m[0].slice(0, 90)}`);
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '\n') ln++; if (s[i] !== '[' && s[i] !== '(') continue; if (s[i] === '(' && !/[^A-Za-z0-9_.]T$/.test(s.slice(Math.max(0, i - 2), i))) continue; const at = `${rel}:${ln}`; if (SKIP.test(at)) continue;
      const L = []; let j = ws(s, i + 1); for (;;) { const r = lit(s, j); if (!r) break; L.push(r[0]); j = ws(s, r[1]); if (s[j] === ',') j = ws(s, j + 1); else break; } if (s[j] !== (s[i] === '[' ? ']' : ')')) continue;
      if (L.length === 4 && cast.has(L[0]) && s[i] === '[' && !cast.has(L[1])) { lines.push({ who: L[0], t: L.slice(1), at }); put(L.slice(1), at, L[0]); } else if (L.length === 3 && L[0] && (s[i] === '(' || /[ .,!?]|[A-ZÀ-Ý]/.test(L[0]) || /[áéíóúãõç]/i.test(L[0]))) put(L, at);
      else if (L.length === 3 && L[0] && L[0] !== L[1] && /^[a-zà-ú]+$/.test(L[0]) && /tr\($/.test(s.slice(i - 3, i))) put(L, at);
    }
  }
  for (const [k, l] of [...Object.entries(RUA), ...Object.entries(ORDEM)]) for (const q of l) put(q.slice(1), 'actors/falas.ts:' + k, k in ORDEM ? 'policia' : 'rua'); return { texts: [...texts.values()], lines, loose, clash };
}
if (process.argv[1]?.endsWith('extract.mjs')) { const r = collect(); console.log(JSON.stringify(process.argv.includes('--lines') ? r.lines : process.argv.includes('--texts') ? r.texts : { texts: r.texts.length, lines: r.lines.length, chars: r.texts.reduce((a, q) => a + q.t[0].length, 0), loose: r.loose, clash: r.clash }, null, 1)); }
