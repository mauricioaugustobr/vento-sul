// Mobile full screen: remembers the player's choice, enters on user gestures, and stays out of the way when turned off.
import { saveSettings, type Settings, type TelaCheia } from './settings.ts';

type DocTela = Document & {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
};
type ElTela = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};
type NavTela = Navigator & { standalone?: boolean };
type OriTela = ScreenOrientation & { lock?: (o: string) => Promise<void>; unlock?: () => void };

const ouvintes = new Set<(ativa: boolean) => void>();
let pedindo = false;

const avisa = () => {
  const on = ativa();
  for (const fn of ouvintes) fn(on);
};

/** True when the game was opened from a Home Screen shortcut, already without browser bars. */
export function instalado(): boolean {
  if (typeof navigator !== 'undefined' && (navigator as NavTela).standalone === true) return true;
  if (typeof matchMedia === 'function') {
    try {
      if (matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches) return true;
    } catch { /* unsupported media query */ }
  }
  return false;
}

/** True when this browser lets the page ask for full screen through the Fullscreen API. */
export function suporta(): boolean {
  if (typeof document === 'undefined') return false;
  const d = document as DocTela, el = d.documentElement as ElTela | null;
  if (!el) return false;
  const ok = d.fullscreenEnabled ?? d.webkitFullscreenEnabled;
  if (ok === false) return false;
  return typeof el.requestFullscreen === 'function' || typeof el.webkitRequestFullscreen === 'function';
}

/** True while the game already occupies the full screen (via Fullscreen API or Home Screen mode). */
export function ativa(): boolean {
  if (instalado()) return true;
  if (typeof document === 'undefined') return false;
  const d = document as DocTela;
  return Boolean(d.fullscreenElement || d.webkitFullscreenElement);
}

/** Asks the browser for full screen and locks landscape where permitted. Must run from a user gesture. */
export function entra(): Promise<boolean> {
  if (typeof document === 'undefined') return Promise.resolve(false);
  if (ativa()) return Promise.resolve(true);
  if (pedindo || !suporta()) return Promise.resolve(false);
  const el = document.documentElement as ElTela;
  const trava = () => {
    try {
      const ori = typeof screen !== 'undefined' ? (screen.orientation as OriTela | undefined) : undefined;
      ori?.lock?.('landscape')?.catch?.(() => { /* not every phone allows it */ });
    } catch { /* orientation lock is optional */ }
  };
  const ok = () => { pedindo = false; trava(); avisa(); return true; };
  const falha = (retry: boolean) => (e: unknown): Promise<boolean> | boolean => {
    if (retry && e instanceof TypeError && typeof el.requestFullscreen === 'function') {
      try {
        const r2 = el.requestFullscreen();
        if (r2 && typeof r2.then === 'function') return r2.then(ok, () => { pedindo = false; return false; });
        return ok();
      } catch { pedindo = false; return false; }
    }
    pedindo = false;
    return false;
  };
  pedindo = true;
  try {
    let retry = false;
    let res: Promise<void> | void;
    if (typeof el.requestFullscreen === 'function') {
      try {
        retry = true;
        res = el.requestFullscreen({ navigationUI: 'hide' });
      } catch {
        retry = false;
        res = el.requestFullscreen();
      }
    } else {
      res = el.webkitRequestFullscreen?.();
    }
    if (res && typeof (res as Promise<void>).then === 'function') {
      return (res as Promise<void>).then(ok, falha(retry));
    }
    pedindo = false;
    trava();
    avisa();
    return Promise.resolve(ativa());
  } catch {
    pedindo = false;
    return Promise.resolve(false);
  }
}

/** Leaves full screen and releases orientation lock. */
export function sai(): Promise<boolean> {
  if (typeof document === 'undefined') return Promise.resolve(false);
  const d = document as DocTela;
  try {
    const ori = typeof screen !== 'undefined' ? (screen.orientation as OriTela | undefined) : undefined;
    ori?.unlock?.();
  } catch { /* optional */ }
  if (!d.fullscreenElement && !d.webkitFullscreenElement) { avisa(); return Promise.resolve(true); }
  try {
    const r = typeof d.exitFullscreen === 'function' ? d.exitFullscreen() : d.webkitExitFullscreen?.();
    if (r && typeof (r as Promise<void>).then === 'function') {
      return (r as Promise<void>).then(() => { avisa(); return true; }, () => false);
    }
    avisa();
    return Promise.resolve(true);
  } catch {
    return Promise.resolve(false);
  }
}

/** Saves the player's choice and applies it right away when on a mobile browser. */
export function escolhe(set: Settings, modo: TelaCheia, mobile: boolean): Promise<boolean> {
  set.fullscreen = modo;
  saveSettings(set);
  const res = modo === 'sim' && mobile ? entra() : modo === 'nao' && !instalado() && ativa() ? sai() : Promise.resolve(ativa());
  avisa();
  return res;
}

/** Notifies whenever full screen state or saved preference changes. */
export function ouve(fn: (ativa: boolean) => void): () => void {
  ouvintes.add(fn);
  const d = typeof document !== 'undefined' ? document : null;
  const f = () => fn(ativa());
  d?.addEventListener?.('fullscreenchange', f);
  d?.addEventListener?.('webkitfullscreenchange', f);
  return () => {
    ouvintes.delete(fn);
    d?.removeEventListener?.('fullscreenchange', f);
    d?.removeEventListener?.('webkitfullscreenchange', f);
  };
}

/** Keeps full screen active on every touch/tap while the player chose "always" on mobile. */
export function acompanha(set: Settings, ativo: () => boolean): () => void {
  const d = typeof document !== 'undefined' ? document : null;
  if (!d?.addEventListener) return () => {};
  const tenta = (e: Event) => {
    if (set.fullscreen !== 'sim' || ativa() || !suporta()) return;
    const ptr = (e as PointerEvent).pointerType;
    if (ptr !== 'touch' && !ativo()) return;
    const target = e.target as Element | null;
    if (target?.closest?.('[data-tela], a[href], input[type="file"]')) return;
    void entra();
  };
  d.addEventListener('pointerup', tenta, { passive: true });
  d.addEventListener('click', tenta, { capture: true });
  return () => {
    d.removeEventListener('pointerup', tenta);
    d.removeEventListener('click', tenta, { capture: true });
  };
}
