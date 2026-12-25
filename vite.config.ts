import { gzipSync } from 'node:zlib';
import { defineConfig, type Plugin } from 'vite';
import { faz, lista } from './tools/leves.ts';

/** The font packages bring an old format (woff) and alphabets that no text of the game uses; every browser that can run the game reads woff2. */
const slimFonts = (): Plugin => ({
  name: 'slim-fonts', enforce: 'pre',
  transform(code, id) { if (!/@fontsource\/.*\.css/.test(id)) return; return { code: code.split(/(?=\/\*)/).filter((b) => !/^\/\* [a-z0-9-]*-vietnamese-/.test(b) && !(/^\/\* [a-z0-9-]*-(cyrillic|greek)/.test(b) && !/^\/\* (fira|russo)/.test(b))).join('').replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/g, ''), map: null }; },
});

/** The physics engine comes as four megabytes of text inside its script. In the finished game it is a file of its own, packed, and compiled while it arrives: less to read and to keep, above all for a phone. */
const fisicaFora = (): Plugin => ({
  name: 'fisica-fora', apply: 'build', enforce: 'pre',
  transform(code, id) {
    if (!/rapier3d-compat[\\/]dist[\\/]rapier\.mjs$/.test(id)) return; const m = /[\w$]+\.toByteArray\("([A-Za-z0-9+/=]{100000,})"\)\.buffer/.exec(code); if (!m) this.error('the physics engine has changed its shape');
    const w = Buffer.from(m[1], 'base64'), bin = this.emitFile({ type: 'asset', name: 'fisica.bin', source: gzipSync(w, { level: 9 }) }), cru = this.emitFile({ type: 'asset', name: 'fisica.wasm', source: w });
    return { code: code.slice(0, m.index) + `__fisica(import.meta.ROLLUP_FILE_URL_${bin}, import.meta.ROLLUP_FILE_URL_${cru})` + code.slice(m.index + m[0].length) + "\nfunction __fisica(bin, cru) { return typeof DecompressionStream === 'undefined' ? cru : fetch(bin).then((r) => { if (!r.ok) throw new Error('physics: ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip')), { headers: { 'Content-Type': 'application/wasm' } }); }); }\n", map: null };
  },
});

/** Lighter copies of the models, which only phones ask for (tools/leves.ts). */
const modelosLeves = (): Plugin => ({
  name: 'modelos-leves', configureServer(s) { const L = new Set(lista()); s.middlewares.use((q, r, next) => { const f = /\/assets\/m\/([bvp]\/\w+\.glb)/.exec(q.url ?? '')?.[1]; if (!f || !L.has(f)) return next(); r.setHeader('Content-Type', 'model/gltf-binary'); r.end(faz(f)); }); },
  generateBundle() { for (const f of lista()) this.emitFile({ type: 'asset', fileName: `assets/m/${f}`, source: faz(f) }); },
});

// Relative base: the same build runs on GitHub Pages, on any static host or from a sub-folder.
export default defineConfig({
  base: './',
  plugins: [slimFonts(), fisicaFora(), modelosLeves()],
  build: { target: 'es2022', chunkSizeWarningLimit: 6500, assetsInlineLimit: 2048, sourcemap: false },
  server: { host: '127.0.0.1' },
});
