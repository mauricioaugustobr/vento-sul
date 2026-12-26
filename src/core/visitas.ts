// Counts visits, clicks in the menus and the steps of the story with Google Analytics, and only on the official address: a copy of the game never reports to this account.
// To count the visits of your own copy, put your own id ("G-...") and your own address here.
import { guardaFonte, original } from './i18n.ts';

export const CONTA = { id: '', host: 'mauricioaugustobr.github.io' };

export type Escolha = 'sim' | 'nao' | null;
const KEY = 'vento-sul.visitas', EUROPA = /^(Europe|Arctic)\/|^Atlantic\/(Azores|Canary|Faeroe|Faroe|Madeira|Reykjavik)$|^Asia\/(Famagusta|Nicosia)$/;
/** `agora` = the visit counts, `espera` = it counts after a yes (people in Europe are asked first), `nunca` = not on this address or not wanted. */
export function quando(id: string, host: string, aqui: string, escolha: Escolha, fuso: string): 'agora' | 'espera' | 'nunca' {
  if (!/^G-[A-Z0-9]{4,}$/.test(id) || aqui !== host || escolha === 'nao') return 'nunca'; return escolha === 'sim' || !EUROPA.test(fuso) ? 'agora' : 'espera';
}

type Dados = Record<string, string | number | boolean>; type Janela = Record<string, unknown> & { dataLayer?: unknown[] };
const escolha = (): Escolha => { try { const v = localStorage.getItem(KEY); return v === 'sim' || v === 'nao' ? v : null; } catch { return null; } };
const agora = () => quando(CONTA.id, CONTA.host, location.hostname, escolha(), Intl.DateTimeFormat().resolvedOptions().timeZone ?? '');
let L: unknown[] | null = null, ouve = false, antes: [string, Dados][] = []; function gtag(..._a: unknown[]) { L?.push(arguments); }

/** What a click is called in the reports: the Portuguese text of the button in every language, without prices and counts, so that one button is one line. */
export const rotulo = (s: string): string => original(s.replace(/\s+/g, ' ').trim()).replace(/R\$\s*[\d.,]+|\d[\d.,:]*/g, '#').replace(/\s+/g, ' ').trim().slice(0, 60);
/** The first line of a button; what stands below it changes with the game. */
const nome = (b: HTMLElement): string => b.dataset.clique ?? b.getAttribute('aria-label') ?? [...b.childNodes].map((n) => (n.nodeType === 3 ? n.nodeValue : n instanceof HTMLElement && n.tagName !== 'SMALL' ? n.textContent : '') ?? '').find((t) => t.trim()) ?? b.className;
function escuta() {
  if (ouve) return; ouve = true; guardaFonte();
  document.addEventListener('click', (e) => { const b = (e.target as Element | null)?.closest?.<HTMLElement>('button, a[href]'); if (!b) return; const n = rotulo(nome(b)); if (!n) return; const d: Dados = { botao: n, tela: b.closest<HTMLElement>('[data-page]')?.dataset.page || 'jogo' }; if (b instanceof HTMLAnchorElement) d.destino = new URL(b.href, location.href).host; visitas.anota('clique', d); }, true);
  // what went wrong, in one short line and a few times at most: no other way to hear about a phone that cannot open the game
  let n = 0; const erro = (m: unknown) => { if (n++ < 4) visitas.anota('exception', { description: String((m as Error)?.message ?? m).slice(0, 90), fatal: false }); }; addEventListener('error', (e) => { if (e.message) erro(e.message); }); addEventListener('unhandledrejection', (e) => erro(e.reason));
}
/** Loads the tag once. Advertising stays off for good. */
function liga() {
  const w = window as unknown as Janela; w['ga-disable-' + CONTA.id] = false; escuta(); if (w.dataLayer) return; L = w.dataLayer = [];
  gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }); gtag('js', new Date()); gtag('config', CONTA.id, { allow_google_signals: false, allow_ad_personalization_signals: false }); for (const [n, d] of antes) gtag('event', n, d); antes = [];
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + CONTA.id; document.head.append(s);
}
export const visitas = {
  /** the counter is set up for this address */ get tem() { return typeof location !== 'undefined' && quando(CONTA.id, CONTA.host, location.hostname, 'sim', '') === 'agora'; },
  /** nobody has answered the notice yet */ get pergunta() { return this.tem && escolha() === null; },
  get conta() { return agora() === 'agora'; },
  abre() { if (this.tem) guardaFonte(); if (agora() === 'agora') liga(); },
  /** Notes something that happened: `jogo_novo`, `missao_fim`, `viagem`… Never a name, an address or anything else about the person. */
  anota(evento: string, dados: Dados = {}) { if (!this.tem) return; const q = agora(); if (q === 'agora' && L) gtag('event', evento, dados); else if (q === 'espera' && antes.length < 20) antes.push([evento, dados]); },
  escolhe(sim: boolean) {
    try { localStorage.setItem(KEY, sim ? 'sim' : 'nao'); } catch { /* storage is optional */ } if (sim) { liga(); return; } antes = [];
    (window as unknown as Janela)['ga-disable-' + CONTA.id] = true; for (const c of document.cookie.split(';')) { const n = c.split('=')[0].trim(); if (/^_ga/.test(n)) for (const d of ['', '; domain=' + location.hostname, '; domain=.' + location.hostname]) document.cookie = `${n}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT${d}`; }
  },
};
