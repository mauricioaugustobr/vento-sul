// The Home Screen icon can resume an old document instead of navigating again.
// After startup an automatic switch requires an installed app and a safe menu.
type Estado = 'inicial' | 'verificando' | 'atual' | 'disponivel' | 'abrindo' | 'falhou';
const valida = (e: unknown): e is string => typeof e === 'string' && /^\d{13}-[a-f0-9]{8}$/.test(e);
const PARAM = 'vsEdicao';

async function ler(url: URL): Promise<string> {
  const ctrl = new AbortController(), limite = setTimeout(() => ctrl.abort(), 7000);
  try {
    const r = await fetch(url, { cache: 'no-store', mode: 'same-origin', redirect: 'error', signal: ctrl.signal });
    if (!r.ok) throw new Error(String(r.status));
    return await r.text();
  } finally { clearTimeout(limite); }
}

export class Atualizacao {
  estado: Estado = 'inicial';
  private consulta?: Promise<void>;
  private proxima = '';
  private ouvintes = new Set<() => void>();
  private ultima = 0;
  private automatica = false;
  readonly edicao: string;
  constructor(edicao: string) { this.edicao = edicao; }
  get id() { return valida(this.edicao) ? this.edicao.slice(-8) : ''; }
  ouvir(fn: () => void) {
    this.ouvintes.add(fn);
    return () => this.ouvintes.delete(fn);
  }
  private muda(e: Estado) {
    this.estado = e;
    for (const fn of this.ouvintes) fn();
  }

  verificar(forcar = true): Promise<void> {
    if (this.consulta) return this.consulta;
    if (!this.id || this.estado === 'abrindo' || (!forcar && Date.now() - this.ultima < 60000)) return Promise.resolve();
    this.ultima = Date.now();
    this.muda('verificando');
    const u = new URL('./versao.json', location.href);
    u.searchParams.set('t', String(this.ultima));
    this.consulta = ler(u).then((texto) => {
      const nova: unknown = JSON.parse(texto)?.edicao;
      if (!valida(nova)) throw new Error('versao.json');
      // A replica still serving yesterday's release must never downgrade a phone.
      const maisRecente = nova.slice(0, 13) > this.edicao.slice(0, 13) && nova.slice(-8) !== this.id;
      if (maisRecente) {
        this.proxima = nova;
        if (new URL(location.href).searchParams.get(PARAM) === nova) this.automatica = false;
        this.muda('disponivel');
      } else {
        this.proxima = '';
        this.automatica = false;
        this.muda(nova.slice(-8) === this.id ? 'atual' : 'falhou');
      }
    }).catch(() => this.muda('falhou')).finally(() => { this.consulta = undefined; });
    return this.consulta;
  }

  /** Only a fresh launch or a return via the installed app can schedule an
   * automatic switch. If the view is unsafe, wait for an eligible menu. */
  noMenu(pode: () => boolean, salvar: () => boolean | 'retomar') {
    if (!this.automatica || this.estado !== 'disponivel' || document.hidden || !pode()) return;
    this.automatica = false;
    return this.aplicar(() => pode() && salvar());
  }

  /** Recheck the HTML itself before navigating. The player may have resumed a
   * mission, closed the pause menu or lost storage/network in the meantime. */
  async aplicar(seguro: () => boolean | 'retomar'): Promise<boolean> {
    if (this.estado !== 'disponivel' || !this.proxima) return false;
    const u = new URL(location.href);
    u.searchParams.set(PARAM, this.proxima);
    u.searchParams.delete('vsTentativa');
    this.muda('abrindo');
    try {
      const html = await ler(u);
      if (!html.includes('<meta name="vs-edicao" content="' + this.proxima + '"')) throw new Error('index.html');
      const acao = !document.hidden && seguro();
      if (!acao) { this.muda('disponivel'); return false; }
      if (acao === 'retomar') {
        // A session marker never modifies the save and a failed navigation
        // cannot resume on the wrong version or in another tab.
        try { sessionStorage.setItem('vento-sul.retomar', this.proxima); } catch { /* Continue on the title screen */ }
      }
      location.replace(u.href);
      return true;
    } catch { this.muda('falhou'); return false; }
  }

  /** One set of listeners for all cities, independent of the renderer. */
  acompanhar(instalado = false) {
    const ctrl = new AbortController(), signal = ctrl.signal;
    let perdeuFoco = false;
    const volta = () => {
      if (document.hidden || this.estado === 'abrindo') return;
      perdeuFoco = false;
      this.automatica = instalado;
      void this.verificar();
    };
    document.addEventListener('visibilitychange', volta, { signal });
    // In split screen the launcher can focus an already visible app.
    if (instalado) {
      window.addEventListener('blur', () => { perdeuFoco = true; }, { signal });
      window.addEventListener('focus', () => { if (perdeuFoco) volta(); }, { signal });
    }
    window.addEventListener('online', volta, { signal });
    window.addEventListener('pageshow', (e) => { if (e.persisted) volta(); }, { signal });
    window.addEventListener('vite:preloadError', () => { void this.verificar(); }, { signal });
    return () => ctrl.abort();
  }

  async iniciar(instalado = false) {
    if (!this.id || !/^https?:$/.test(location.protocol)) return false;
    this.automatica = instalado;
    this.acompanhar(instalado);
    const u = new URL(location.href), tentativa = u.searchParams.get(PARAM);
    if (tentativa === this.edicao) {
      u.searchParams.delete(PARAM);
      try { history.replaceState(history.state, '', u); } catch { /* cosmetic */ }
    }
    // Never hold a game hostage to a slow version check, or reload in a loop
    // if a proxy serves stale HTML. A late response remains available in the menu.
    let partidaLiberada = false;
    const consulta = this.verificar().then(() => {
      if (partidaLiberada || tentativa === this.proxima) return false;
      return this.aplicar(() => !partidaLiberada);
    });
    let t: ReturnType<typeof setTimeout> | undefined;
    const limite = new Promise<false>(fim => { t = setTimeout(() => fim(false), 1300); });
    try { return await Promise.race([consulta, limite]); }
    finally { partidaLiberada = true; clearTimeout(t); }
  }
}

export const atualizacao = new Atualizacao(typeof document === 'undefined' ? '' :
  document.querySelector?.<HTMLMetaElement>('meta[name="vs-edicao"]')?.content ?? '');
