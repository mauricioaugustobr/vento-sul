import { tr, money, type Txt } from '../core/i18n.ts';
import { SPEC, nameOf } from '../physics/specs.ts';
import { boleto, pagarBoleto, TAG, MENSALIDADE } from '../game/pedagio.ts';
import { h, icon, button } from './dom.ts';
import type { Hud } from './hud.ts';

export const NOME_TAG:Txt = [TAG,TAG,TAG];
const t=(a:string,b:string,c:string)=>tr([a,b,c]);

export function tagPanel(H:Hud) {
  const g=H.g, d=g.dir!, s=d.save;
  const painel=h('div','imoveis vaiparar');
  function montar(foco=-1) {
    const dia=g.env.day, lista=h('div','fichas');
    const preco=money(MENSALIDADE);
    painel.replaceChildren(
      h('div','orientacao',h('p','',t('Dia','Day','Día')+' '+(dia+1)),h('b','',money(g.player.money))),
      h('p','dim',t(
        'Use a faixa verde em qualquer pedágio. Cada carro paga '+preco+' a cada 30 dias, mais as passagens. O boleto abre três dias antes do vencimento.',
        'Use the green lane at any toll plaza. Each car costs '+preco+' every 30 days plus tolls. Pay from three days before the due date.',
        'Usa el carril verde en cualquier peaje. Cada auto paga '+preco+' cada 30 días más los peajes. Puedes pagar desde tres días antes de vencer.')),
      lista);
    s.garage.forEach((c,i)=>{
      if(SPEC[c.id]?.kind!=='carro') return;
      const b=boleto(c,dia), titulo=b.vencida ? t('Bloqueada','Blocked','Bloqueada') :
        b.ativa?t('Ativa','Active','Activa'):t('Sem tag','No tag','Sin tag');
      const estado=b.instalada?titulo+' · '+(b.vencida?t('Venceu no dia','Overdue since day','Venció el día'):t('Vence no dia','Due on day','Vence el día'))+' '+(c.vaiParar!.vence+1):titulo;
      const cor=h('i','sw'); cor.style.background='#'+c.c1.toString(16).padStart(6,'0');
      const nome=h('b','',cor,nameOf(c.id,c.kit)+' #'+(i+1));
      const card=h('div','imovel'+(b.ativa?' meu':b.vencida?' atraso':''),
        h('div','titulo',icon('carro'),h('div','',nome,h('small','',estado))));
      const taxa=h('div','acoes',h('strong','valor',money(b.valor)));
      if(c.vaiParar)card.append(h('small','',preco+' + '+money(c.vaiParar.uso)+' · '+b.passagens+' '+t('passagens','crossings','pasos')));
      if(!b.instalada||b.disponivel){
        const acao=button(b.instalada?t('Pagar boleto','Pay bill','Pagar factura'):t('Instalar tag','Install tag','Instalar tag'),()=>{
          const anterior=c.vaiParar, saldo=g.player.money;
          s.money=saldo;
          if(!pagarBoleto(s,i,dia)) {g.audio?.ui('erro');H.toast(['Dinheiro insuficiente','Not enough money','Dinero insuficiente'],money(b.valor),'erro');return;}
          g.player.money=s.money;
          if(!d.store()){
            if(anterior)c.vaiParar=anterior;else delete c.vaiParar;
            s.money=g.player.money=saldo;return;
          }
          H.toast(NOME_TAG,[ 'Tag ativa em todas as rodovias.', 'Tag active on all highways.', 'Tag activa en todas las carreteras.' ],'salvo');
          g.audio?.ui('caixa');montar(i);
        },'btn main');
        taxa.append(acao);
      } else taxa.append(h('small','',t('Próximo boleto','Next bill','Próxima factura')));
      card.append(taxa);card.tabIndex=-1;
      if(foco===i)requestAnimationFrame(()=>card.focus());
      lista.append(card);
    });
    if (!lista.childElementCount) lista.append(h('p','dim',t(
      'Compre um carro nos Classificados ou registre o seu na oficina para instalar uma tag.',
      'Buy a car in Classifieds or register yours at the workshop to install a tag.',
      'Compra un auto en Clasificados o registra el tuyo en el taller para instalar la tag.')));
  }
  montar();return painel;
}
