import { money, tr, type Txt } from '../core/i18n.ts';
import { CAMINHO, CHEGUEI, destinos, DICO, PULAR, SEM_SALDO, SEM_TAXI, type Destino } from '../game/taxi.ts';
import { button, h, put } from './dom.ts';
import type { Hud } from './hud.ts';
import './taxi.css';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
export const CHAMAR = T('Chamar um táxi', 'Call a taxi', 'Llamar un taxi');
const DESTINO = T('Pra onde vamos?', 'Where to?', '¿Adónde vamos?');
const TROCAR = T('Trocar destino', 'Change destination', 'Cambiar destino');
const CANCELAR = T('Cancelar corrida', 'Cancel ride', 'Cancelar viaje');
const PAGAR = T('Você paga ao embarcar.', 'Pay when you get in.', 'Pagas al subir.');
const PEDIR = T('Pedir táxi', 'Request taxi', 'Pedir taxi');
const SAIR = T('Saia do veículo para chamar o táxi.', 'Leave your vehicle to call a taxi.', 'Baja del vehículo para pedir un taxi.');
const NA_RUA = T('Peça o táxi a pé, na rua.', 'Call a taxi on foot, out on the street.', 'Pide un taxi a pie, en la calle.');
const PERTINHO = T('Você já está perto', 'Already nearby', 'Ya estás cerca');
const CORRIDA = T('Em viagem', 'On the way', 'En viaje');

export function taxiPanel(H: Hud) {
  const g = H.g, taxi = g.dir!.taxi, p = g.player;
  const painel = h('div', 'tx-app');
  const img = document.createElement('img');
  img.src = './assets/taxi/dico.svg'; img.alt = ''; img.width = img.height = 72;
  const card = h('div', 'tx-cartao', img,
    h('div', '', h('strong', '', DICO), h('span', '', 'Marujo · ' + tr(T('Amarelo', 'Yellow', 'Amarillo')))));
  const trecho = (d: number) => d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km';
  function rota(d: Destino) {
    return h('div', 'tx-rota', h('div', '', h('strong', '', tr(d.nome)), h('small', '', trecho(d.distancia))), h('b', '', money(d.preco)));
  }
  function mostrar(...itens: HTMLElement[]) {
    painel.replaceChildren(card, ...itens);
    const tela = painel.closest('.scr');
    if (tela) {
      tela.scrollTop = 0;
      if (g.input.device !== 'toque') painel.querySelector<HTMLButtonElement>('button:enabled')?.focus({ preventScroll: true });
    }
  }
  const aviso = (msg: Txt) => h('p', 'tx-aviso', tr(msg));
  function confirmar(d: Destino) {
    const saldo = p.money >= d.preco, msg = aviso(saldo ? PAGAR : SEM_SALDO);
    const pedir = button(tr(PEDIR) + ' · ' + money(d.preco), () => {
      const falha = taxi.pedir(d);
      if (falha) { put(msg, tr(falha)); g.audio?.ui('erro'); return; }
      H.pages.clear();
    }, 'tx-acao');
    pedir.disabled = !saldo;
    mostrar(rota(d), msg, pedir, button(tr(TROCAR), lista, 'tx-voltar'));
  }
  function lista() {
    const corrida = taxi.atual;
    if (corrida) {
      const dentro = taxi.embarcado;
      const status = dentro ? CORRIDA : corrida.fase === 'esperando' ? CHEGUEI : CAMINHO;
      mostrar(aviso(status), rota(corrida.destino), button(tr(dentro ? PULAR : CANCELAR), () => {
        H.pages.clear();
        if (dentro) taxi.pular(); else taxi.cancelar();
      }, 'tx-acao'));
      return;
    }
    const pode = taxi.disponivel;
    const titulo = pode ? DESTINO : p.auto ? SAIR : g.predios.dentro || p.walker.mode !== 'chao' ? NA_RUA : SEM_TAXI;
    const opcoes = destinos(g).map(d => {
      const b = button(rota(d), () => confirmar(d), 'tx-opcao');
      b.disabled = !pode || d.distancia < 40;
      if (d.distancia < 40) put(b.querySelector('small')!, tr(PERTINHO));
      return b;
    });
    mostrar(h('p', 'tx-pergunta', tr(titulo)), ...opcoes);
  }
  lista();
  return painel;
}
