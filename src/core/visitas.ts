// The official game counts page visits only after an explicit yes, regardless of location.
export const CONTA = { id: 'G-4ND0NBK4FL', host: 'mauricioaugustobr.github.io' };
const PATH = '/vento-sul/', KEY = 'vento-sul.visitas', PREFIX = 'ventosul';
export type Escolha = 'sim' | 'nao' | null;
type Janela = Window & { dataLayer?: unknown[]; [key: `ga-disable-${string}`]: boolean };
const janela = () => window as unknown as Janela;

function oficial() {
  if (typeof location === 'undefined' || !/^G-[A-Z0-9]{4,}$/.test(CONTA.id) || location.origin !== 'https://' + CONTA.host) return false;
  const q = new URLSearchParams(location.search);
  return (location.pathname === PATH || location.pathname === PATH + 'index.html') &&
    !navigator.webdriver && !q.has('manual') && !q.has('norender') && !q.has('direto');
}

let memoria: Escolha = null;
function escolha(): Escolha {
  if (memoria !== null) return memoria;
  try { const v = localStorage.getItem(KEY); return v === 'sim' || v === 'nao' ? v : null; } catch { return null; }
}

// A city change reloads the document. main.ts consumes these flags immediately after abre().
function viagem() {
  try { return !!(sessionStorage.getItem('vento-sul.viagem') || sessionStorage.getItem('vento-sul.novo')); }
  catch { return false; }
}

function gtag(..._args: unknown[]) { janela().dataLayer?.push(arguments); }
function liga() {
  const w = janela(), chave = `ga-disable-${CONTA.id}` as const;
  if (w.dataLayer) {
    if (w[chave]) { w[chave] = false; gtag('consent', 'update', { analytics_storage: 'granted' }); }
    return;
  }
  w[chave] = false;
  w.dataLayer = [];
  gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('js', new Date());
  // config sends a single automatic page_view. Never forward query strings or gameplay events.
  gtag('config', CONTA.id, {
    page_location: location.origin + PATH, page_referrer: '', page_title: 'Vento Sul',
    cookie_prefix: PREFIX, cookie_path: PATH, cookie_domain: CONTA.host,
    allow_google_signals: false, allow_ad_personalization_signals: false,
  });
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY && e.key !== null) return;
    memoria = null;
    if (escolha() !== 'sim') desliga();
  });
  try {
    const s = document.createElement('script');
    s.async = true;
    s.dataset.visitas = '';
    s.referrerPolicy = 'no-referrer';
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + CONTA.id;
    document.head.append(s);
  } catch { /* a blocked tag must not interrupt boot */ }
}

function desliga() {
  const w = janela();
  w[`ga-disable-${CONTA.id}`] = true;
  if (w.dataLayer) gtag('consent', 'update', { analytics_storage: 'denied' });
  // Other projects share the GitHub Pages domain. Only expire our two cookies.
  for (const nome of [PREFIX + '_ga', PREFIX + '_ga_' + CONTA.id.slice(2)]) {
    try { document.cookie = `${nome}=; Max-Age=0; path=${PATH}; domain=${CONTA.host}`; } catch { /* cookies blocked */ }
  }
}

export const visitas = {
  get tem() { return oficial(); },
  get pergunta() { return this.tem && escolha() === null; },
  get conta() { return this.tem && escolha() === 'sim'; },
  abre() { if (this.conta && !viagem()) liga(); },
  /** Keep existing game calls inert. There is no event listener or pending event queue. */
  anota(_evento: string, _dados?: Record<string, string | number | boolean>) {},
  escolhe(sim: boolean) {
    if (!this.tem) return;
    memoria = sim ? 'sim' : 'nao';
    try { localStorage.setItem(KEY, memoria); } catch { /* keep this choice in memory */ }
    if (sim) liga(); else desliga();
  },
};
