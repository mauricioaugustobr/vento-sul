// What kind of device the game runs on. A phone closes a page that asks for too much memory, so phones and tablets get lighter models, smaller textures and streamed music; computers keep everything.
const q = typeof location === 'undefined' ? null : new URLSearchParams(location.search), nav = typeof navigator === 'undefined' || typeof document === 'undefined' ? null : (navigator as Navigator & { deviceMemory?: number }), ua = nav?.userAgent ?? '', dedos = nav?.maxTouchPoints ?? 0;
const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && dedos > 1);
export const APARELHO = {
  /** Phone or tablet. `?celular` in the address tries it on a computer, `?celular=0` the other way round. */
  movel: q?.has('celular') ? q.get('celular') !== '0' : ios || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches),
  /** iPhone or iPad, whatever the browser is called */ ios,
  /** Little memory. Only some browsers say how much there is. */ fraco: (nav?.deviceMemory ?? 8) <= 2,
};

// ---- a phone closes a page that takes too much, without a word. A note is left while the game opens; whoever finds one from last time starts with less
const NOTA = 'vento-sul.abrindo', LEVE = 'vento-sul.leve', le = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') as { n: number; t: number } | null; } catch { return null; } }, poe = (k: string, n: number | null) => { try { if (n === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify({ n, t: Date.now() })); } catch { /* storage is optional */ } };
/** How much has to be given up, 0 to 2: one more than last time when that ended badly, and what was needed then for two weeks after. */
export function aperto(): number { const a = le(NOTA), b = le(LEVE), n = Math.min(2, a && Date.now() - a.t < 3 * 3600e3 ? a.n + 1 : b && Date.now() - b.t < 14 * 86400e3 ? b.n : APARELHO.fraco ? 1 : 0); if (n && n !== b?.n) poe(LEVE, n); return n; }
/** Leaves the note, and takes it away when all is well or when the player goes somewhere else. */
export function vigia(n: number, secs: number) { poe(NOTA, n); const fim = () => { poe(NOTA, null); clearTimeout(t); removeEventListener('pagehide', fim); document.removeEventListener('visibilitychange', fim); }, t = setTimeout(fim, secs * 1000); addEventListener('pagehide', fim); document.addEventListener('visibilitychange', fim); }
