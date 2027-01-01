import { atualizacao as app } from '../core/atualizacao.ts';
import { tr, type Txt } from '../core/i18n.ts';
import { SAVE_ERROR } from '../core/save.ts';
import { button, h, icon } from './dom.ts';
import type { Hud } from './hud.ts';
import type { Page } from './pages.ts';

const conferir: Txt = ['Verificar atualização', 'Check for updates', 'Buscar actualizaciones'];
const pronto: Txt = ['Jogo atualizado', 'Game up to date', 'Juego actualizado'];
const procurando: Txt = ['Verificando…', 'Checking…', 'Verificando…'];
const carregando: Txt = ['Atualizando…', 'Updating…', 'Actualizando…'];
const atualizar: Txt = ['Atualizar agora', 'Update now', 'Actualizar ahora'];
const guardar: Txt = ['Salvar e atualizar', 'Save and update', 'Guardar y actualizar'];
const inicio: Txt = ['Atualize na tela inicial', 'Update from the title screen', 'Actualiza en la pantalla inicial'];
const tentar: Txt = ['Falha na verificação. Tentar de novo', 'Check failed. Try again', 'Error de verificación. Reintentar'];

/** The button stays outside the scrolling list. Only the title and an ordinary
 * free-roam pause can hand a running session to a new release automatically. */
export function botaoVersao(H: Hud, page: Page, titulo: boolean) {
  if (!app.id) return;
  const g = H.g, d = g.dir!;
  const bloqueado = () => !titulo && !!(d.run || d.ending || d.quiet || g.mundo?.bilhete || g.player.me.down || g.police?.level);
  let manual = false, faltaSalvar = false;
  const livre = () => H.pages.top === page && !page.el.classList.contains('deep') &&
    page.el.dataset.escolhendo === undefined && !H.vida.signal.aborted && !bloqueado();
  const seguro = () => livre() && (titulo || (g.paused && g.player.control && !g.player.locked &&
    !g.player.auto && !g.player.enter && g.player.walker.mode === 'chao' && !g.predios.cabine));
  const salvar = (): boolean | 'retomar' => {
    if (!livre()) return false;
    if (titulo) return true;
    if (d.store()) return 'retomar';
    faltaSalvar = true;
    return false;
  };
  const rotulo = h('span'), id = h('small', '', app.id);
  const b = button('', () => {
    manual = true;
    faltaSalvar = false;
    if (app.estado !== 'disponivel') { void app.verificar(); return; }
    if (bloqueado()) return;
    void app.aplicar(salvar);
  }, 'vs-versao');
  b.replaceChildren(icon('recarregar'), rotulo, id);
  b.setAttribute('aria-live', 'polite');
  page.el.querySelector('.lead')!.append(b);
  const pintar = () => {
    const e = app.estado, nova = e === 'disponivel';
    if (e === 'verificando') faltaSalvar = false;
    const texto = e === 'abrindo' ? carregando : e === 'verificando' ? procurando :
      e === 'falhou' ? tentar : nova ? (faltaSalvar ? SAVE_ERROR : bloqueado() ? inicio : titulo ? atualizar : guardar) :
      e === 'atual' && manual ? pronto : conferir;
    b.dataset.estado = e;
    b.disabled = e === 'verificando' || e === 'abrindo' || (nova && bloqueado());
    rotulo.textContent = tr(texto);
    // The page is mounted synchronously just after its controls are built.
    if (nova && !faltaSalvar) queueMicrotask(() => { void app.noMenu(seguro, salvar); });
  };
  const desligar = app.ouvir(pintar);
  pintar();
  void app.verificar(false);
  return { pintar, desligar };
}
