// Mobile browsers can close the page under memory pressure. The graphics
// profile controls texture and mesh budgets; audio continues to stream.
const q = typeof location === 'undefined' ? null : new URLSearchParams(location.search), nav = typeof navigator === 'undefined' || typeof document === 'undefined' ? null : (navigator as Navigator & { deviceMemory?: number }), ua = nav?.userAgent ?? '', dedos = nav?.maxTouchPoints ?? 0;
const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && dedos > 1);
export const APARELHO = {
  /** Phone or tablet. `?celular` in the address tries it on a computer, `?celular=0` the other way round. */
  movel: q?.has('celular') ? q.get('celular') !== '0' : ios || /Android/i.test(ua) || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches),
  /** iPhone or iPad, whatever the browser is called */ ios,
  memoria: nav?.deviceMemory,
  /** Little memory. Only some browsers say how much there is. */ fraco: (nav?.deviceMemory ?? 8) <= 2,
};

// ---- a phone closes a page that takes too much, without a word. A note is left while the game opens; whoever finds one from last time starts with less
const NOTA = 'vento-sul.abrindo', LEVE = 'vento-sul.leve', le = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') as { n: number; t: number } | null; } catch { return null; } }, poe = (k: string, n: number | null) => { try { if (n === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify({ n, t: Date.now() })); } catch { /* storage is optional */ } };
/** A failed start gets one day of reduced detail. Repeated failures keep
 * the smallest profile for two weeks. A voluntary app switch is safe. */
export function aperto(): number {
  const a = le(NOTA), b = le(LEVE);
  const falhou = a && Date.now() - a.t < 3 * 3600e3;
  const guardar = b && Date.now() - b.t < (b.n > 1 ? 14 : 1) * 86400e3;
  const n = Math.min(2, falhou ? a.n + 1 : guardar ? b.n : APARELHO.fraco ? 1 : 0);
  if (n && (falhou || !guardar || n !== b?.n)) poe(LEVE, n);
  return n;
}

let cancelar: (() => void) | undefined;
export function fimDaAbertura() { cancelar?.(); }

/** Start the timeout only after the scene can be drawn. Replacing a guard
 * cancels its timer, so a previous city cannot clear the next one's note. */
export function vigia(n: number, secs?: number) {
  fimDaAbertura();
  if (document.hidden) return;
  poe(NOTA, n);
  const fim = () => {
    poe(NOTA, null);
    clearTimeout(timer);
    removeEventListener('pagehide', fim);
    document.removeEventListener('visibilitychange', fim);
    cancelar = undefined;
  };
  const timer = secs ? setTimeout(fim, secs * 1000) : undefined;
  cancelar = fim;
  addEventListener('pagehide', fim);
  document.addEventListener('visibilitychange', fim);
}

/** An explicit change in Settings retries the selected profile on reload.
 * The RAM floor still applies and another failed boot re-enables recovery. */
export function tentarQualidade() {
  fimDaAbertura();
  poe(LEVE, null);
}
