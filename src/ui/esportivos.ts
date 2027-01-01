import { arquivo } from '../core/arquivos.ts';
import { money, num, tr, type Txt } from '../core/i18n.ts';
import { CV, ESPORTE, SEM_ENTREGA, type Item } from '../game/shops.ts';
import { button, h, icon } from './dom.ts';
import type { Hud } from './hud.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
const MOTORES = {
  aspirado: T('Aspirado', 'Naturally aspirated', 'Atmosférico'),
  boxer: T('Boxer', 'Boxer', 'Bóxer'),
  turbo: T('Turbo', 'Turbo', 'Turbo'),
  eletrico: T('Elétrico', 'Electric', 'Eléctrico'),
  hibrido: T('Híbrido', 'Hybrid', 'Híbrido'),
};
const TESTE = T('Test drive', 'Test drive', 'Prueba de manejo');
const TERMOS = T('Grátis até você sair do carro na cidade.', 'Free until you get out in town.', 'Gratis hasta que bajes del auto en la ciudad.');
const A_PE = T('Para testar, vá a pé até uma rua da cidade fora de missão ou perseguição.', 'To test drive, walk to a city street outside missions and pursuits.', 'Para probarlo, ve a pie a una calle de la ciudad sin misiones ni persecuciones.');

/** Browse the models without charging for a tap on an ad. The selected listing
 * handles the purchase, just as it does at the dealer or on the phone. */
export function fichaEsportiva(H: Hud, ofertas: Item[], primeira: Item, comprar: (it: Item) => boolean) {
  const g = H.g, d = g.dir!, p = g.player;
  let i = ofertas.indexOf(primeira);
  const voltar = button(icon('atras'), () => H.pages.back());
  voltar.setAttribute('aria-label', tr(T('Voltar', 'Back', 'Volver')));
  const indice = h('span'), ano = h('span'), nome = h('h2'), motor = h('p'), dados = h('div', 'dados'),
    foto = h('img') as HTMLImageElement, valor = h('b'), aviso = h('p', 'aviso');
  foto.alt = '';
  aviso.setAttribute('role', 'status');
  const testar = button(tr(TESTE), () => {
    if (!d.testar(ofertas[i].esportivo!.id)) {
      g.audio?.ui('erro');
      aviso.textContent = tr(SEM_ENTREGA);
      return;
    }
    H.pages.clear();
    H.toast(TESTE, TERMOS, 'carro');
  }, 'teste');
  const adquirir = button(tr(T('Comprar', 'Buy', 'Comprar')), () => {
    if (!comprar(ofertas[i])) aviso.textContent = tr(SEM_ENTREGA);
  }, 'comprar');
  const dado = (n: number, un: string) => h('span', '', h('b', '', num(n)), un);
  const pintar = () => {
    const it = ofertas[i], c = it.esportivo!;
    indice.textContent = String(i + 1).padStart(2, '0') + ' / ' + ofertas.length;
    ano.textContent = String(c.ano);
    nome.textContent = c.nome;
    foto.src = arquivo(it.pic!);
    motor.textContent = [tr(MOTORES[c.motor]), c.litros ? num(c.litros, 1) + ' L' : '', c.drv === 'a' ? 'AWD' : 'RWD'].filter(Boolean).join(' · ');
    dados.replaceChildren(dado(c.hp, tr(CV)), dado(c.top, 'km/h'), dado(c.m, 'kg'));
    valor.textContent = money(it.price);
    adquirir.disabled = p.money < it.price || !!it.off;
    testar.disabled = !d.podeTestar();
    aviso.textContent = tr(!testar.disabled || p.auto?.tag === 'teste' ? TERMOS : A_PE);
  };
  const trocar = (lado: number) => {
    i = (i + lado + ofertas.length) % ofertas.length;
    g.audio?.ui('passa');
    pintar();
  };
  const ant = button(icon('lemeesq'), () => trocar(-1)), prox = button(icon('lemedir'), () => trocar(1));
  ant.setAttribute('aria-label', tr(T('Anterior', 'Previous', 'Anterior')));
  prox.setAttribute('aria-label', tr(T('Próximo', 'Next', 'Siguiente')));
  nome.setAttribute('aria-live', 'polite');
  const el = h('div', 'page esportivo', h('section', '',
    h('header', '', voltar, h('strong', '', tr(ESPORTE)), h('span', '', money(p.money))),
    h('div', 'estudio', foto, h('nav', '', ant, indice, prox)),
    h('div', 'modelo', ano, nome, motor, dados, valor, h('div', 'acoes', testar, adquirir), aviso)));
  pintar();
  H.pages.remember();
  H.pages.push({ id: 'esportivo', el, first: testar.disabled ? 'nav button:last-child' : '.teste',
    key: c => {
      if (c !== 'KeyQ' && c !== 'KeyE') return false;
      trocar(c === 'KeyQ' ? -1 : 1);
      return true;
    },
    pad: b => {
      if (b !== 4 && b !== 5) return false;
      trocar(b === 4 ? -1 : 1);
      return true;
    },
  });
}
