// Counts visits with Google Analytics, and only on the official address: a copy of the game never reports to this account.
// To count the visits of your own copy, put your own id ("G-...") and your own address here.
export const CONTA = { id: '', host: 'mauricioaugustobr.github.io' };

export type Escolha = 'sim' | 'nao' | null;
const KEY = 'vento-sul.visitas', EUROPA = /^(Europe|Arctic)\/|^Atlantic\/(Azores|Canary|Faeroe|Faroe|Madeira|Reykjavik)$|^Asia\/(Famagusta|Nicosia)$/;
/** `agora` = the visit counts, `espera` = it counts after a yes (people in Europe are asked first), `nunca` = not on this address or not wanted. */
export function quando(id: string, host: string, aqui: string, escolha: Escolha, fuso: string): 'agora' | 'espera' | 'nunca' {
  if (!/^G-[A-Z0-9]{4,}$/.test(id) || aqui !== host || escolha === 'nao') return 'nunca'; return escolha === 'sim' || !EUROPA.test(fuso) ? 'agora' : 'espera';
}

type Janela = Record<string, unknown> & { dataLayer?: unknown[] };
const escolha = (): Escolha => { try { const v = localStorage.getItem(KEY); return v === 'sim' || v === 'nao' ? v : null; } catch { return null; } };
const agora = () => quando(CONTA.id, CONTA.host, location.hostname, escolha(), Intl.DateTimeFormat().resolvedOptions().timeZone ?? '');
/** Loads the tag once. Advertising stays off for good. */
function liga() {
  const w = window as unknown as Janela; w['ga-disable-' + CONTA.id] = false; if (w.dataLayer) return; const L: unknown[] = (w.dataLayer = []); function gtag(..._a: unknown[]) { L.push(arguments); }
  gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }); gtag('js', new Date()); gtag('config', CONTA.id, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + CONTA.id; document.head.append(s);
}
export const visitas = {
  /** the counter is set up for this address */ get tem() { return quando(CONTA.id, CONTA.host, location.hostname, 'sim', '') === 'agora'; },
  /** nobody has answered the notice yet */ get pergunta() { return this.tem && escolha() === null; },
  get conta() { return agora() === 'agora'; },
  abre() { if (agora() === 'agora') liga(); },
  escolhe(sim: boolean) {
    try { localStorage.setItem(KEY, sim ? 'sim' : 'nao'); } catch { /* storage is optional */ } if (sim) { liga(); return; }
    (window as unknown as Janela)['ga-disable-' + CONTA.id] = true; for (const c of document.cookie.split(';')) { const n = c.split('=')[0].trim(); if (/^_ga/.test(n)) for (const d of ['', '; domain=' + location.hostname, '; domain=.' + location.hostname]) document.cookie = `${n}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT${d}`; }
  },
};
