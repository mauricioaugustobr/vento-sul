// What one hears in the supermarket: the man with the microphone, his shouts on the birthday of the house, and the clerks at the tills.
import type { Txt } from '../core/i18n.ts';

export const LOCUTOR: Txt[] = [
  ['Atenção, freguesia! Picanha a quarenta e nove e noventa o quilo! É só até acabar o estoque!', 'Attention, shoppers! Top sirloin at forty-nine ninety a kilo! Only while stocks last!', '¡Atención, clientela! ¡Picaña a cuarenta y nueve con noventa el kilo! ¡Solo hasta agotar existencias!'],
  ['Olha a cerveja, minha gente! Dois e setenta e nove a latinha! Hoje tem churrasco!', 'Look at that beer, people! Two seventy-nine a can! There’s a barbecue tonight!', '¡Miren la cerveza, mi gente! ¡Dos con setenta y nueve la lata! ¡Hoy hay asado!'],
  ['Atenção, dono do Uno branco com escada no teto: o senhor está parado na vaga de idoso.', 'Attention, owner of the white Uno with a ladder on the roof: you are parked in a senior’s space.', 'Atención, dueño del Uno blanco con escalera en el techo: está estacionado en un lugar para mayores.'],
  ['Caixa rápido é até dez volumes! Dez! Eu estou vendo o senhor aí com trinta e dois.', 'The express till is for ten items! Ten! I can see you there with thirty-two.', '¡La caja rápida es hasta diez artículos! ¡Diez! Lo estoy viendo ahí con treinta y dos.'],
  ['Perdeu-se um menino de cinco anos no corredor de biscoito. Ele mandou avisar que não quer ser encontrado.', 'A five-year-old boy is lost in the biscuit aisle. He sends word that he does not want to be found.', 'Se perdió un niño de cinco años en el pasillo de galletas. Manda decir que no quiere que lo encuentren.'],
  ['Papel higiênico, doze rolos, nove e noventa e nove! Sem empurrar, tem pra todo mundo!', 'Toilet paper, twelve rolls, nine ninety-nine! No pushing, there’s enough for everybody!', '¡Papel higiénico, doce rollos, nueve con noventa y nueve! ¡Sin empujar, hay para todos!'],
  ['Quem abriu o pote de requeijão no corredor quatro, a câmera viu. Agora leva, né?', 'Whoever opened the cheese spread in aisle four: the camera saw you. So now you’re buying it, right?', 'A quien abrió el pote de queso crema en el pasillo cuatro: la cámara lo vio. Ahora se lo lleva, ¿no?'],
  ['Banana prata a três e noventa e nove! Tá mais barata que conselho de cunhado!', 'Bananas at three ninety-nine! Cheaper than a brother-in-law’s advice!', '¡Banana a tres con noventa y nueve! ¡Más barata que consejo de cuñado!'],
  ['Dona Marlene, o seu marido está esperando na frente da loja. Há quarenta minutos.', 'Mrs. Marlene, your husband is waiting at the front of the shop. He has been for forty minutes.', 'Doña Marlene, su marido la espera en la entrada. Hace cuarenta minutos.'],
  ['Supermercados Guanabelo: tudo por vocês!', 'Guanabelo Supermarkets: anything for all of you!', 'Supermercados Guanabelo: ¡todo por ustedes!'],
];
/** The birthday: before the doors open, when they do, when something runs out, when time does. */
export const FESTA: Record<'fila' | 'abriu' | 'acabou' | 'corre', Txt> = {
  fila: ['Vai abrir! Vai abrir! Sem empurra-empurra, que tem oferta pra todo mundo!', 'We’re about to open! No pushing, there are offers for everybody!', '¡Vamos a abrir! ¡Sin empujones, que hay ofertas para todos!'],
  abriu: ['Abriu! Bem-vindos ao Aniversário Guanabelo!', 'Doors open! Welcome to the Guanabelo Birthday Sale!', '¡Abrimos! ¡Bienvenidos al Aniversario Guanabelo!'],
  acabou: ['Acabou! Acabou! Agora, só no ano que vem!', 'All gone! All gone! Come back next year!', '¡Se acabó! ¡Se acabó! ¡Ahora, solo el año que viene!'],
  corre: ['Olha a hora, minha gente! Quem encheu o carrinho, corre pro caixa!', 'Watch the clock, people! If your trolley is full, run for the till!', '¡Miren la hora, mi gente! ¡Quien llenó el carrito, corra a la caja!'],
};
export const CAIXA: Txt[] = [
  ['CPF na nota?', 'Tax number on the receipt?', '¿Número fiscal en el recibo?'],
  ['Crédito ou débito?', 'Credit or debit?', '¿Crédito o débito?'],
  ['Vai querer sacola? É dez centavos.', 'Do you want a bag? It’s ten cents.', '¿Quiere bolsa? Son diez centavos.'],
  ['Próximo!', 'Next!', '¡Siguiente!'],
  ['Esse aqui tá sem preço. Ô, Cláudio! Vê o preço do biscoito!', 'This one has no price on it. Hey, Cláudio! Price check on the biscuits!', 'Este no tiene precio. ¡Eh, Cláudio! ¡Fíjate el precio de las galletas!'],
  ['Tem o cartão Guanabelo? Não? Quer fazer? É rapidinho.', 'Do you have the Guanabelo card? No? Want one? It only takes a minute.', '¿Tiene la tarjeta Guanabelo? ¿No? ¿Quiere hacerla? Es rapidito.'],
];
