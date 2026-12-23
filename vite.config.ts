import { defineConfig, type Plugin } from 'vite';

/** The font packages bring an old format (woff) and alphabets that no text of the game uses; every browser that can run the game reads woff2. */
const slimFonts = (): Plugin => ({
  name: 'slim-fonts', enforce: 'pre',
  transform(code, id) { if (!/@fontsource\/.*\.css/.test(id)) return; return { code: code.split(/(?=\/\*)/).filter((b) => !/^\/\* [a-z0-9-]*-vietnamese-/.test(b) && !(/^\/\* [a-z0-9-]*-(cyrillic|greek)/.test(b) && !/^\/\* (fira|russo)/.test(b))).join('').replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/g, ''), map: null }; },
});

// Relative base: the same build runs on GitHub Pages, on any static host or from a sub-folder.
export default defineConfig({
  base: './',
  plugins: [slimFonts()],
  build: { target: 'es2022', chunkSizeWarningLimit: 6500, assetsInlineLimit: 2048, sourcemap: false },
  server: { host: '127.0.0.1' },
});
