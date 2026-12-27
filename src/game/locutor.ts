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
/** The two commercials that find the couple on the sofa. */
export const COMERCIAL: Record<'beleza' | 'aniversario', Txt> = {
  beleza: ['Começou a Semana da Beleza Guanabelo! Xampu, esmalte, batom e perfume com preço de pai pra filho! Cabelo liso, sim! Bolso liso, não!', 'Guanabelo Beauty Week is on! Shampoo, nail polish, lipstick and perfume at family prices! Straight hair, yes! Straight to being broke, no!', '¡Empezó la Semana de la Belleza Guanabelo! ¡Champú, esmalte, labial y perfume a precio de familia! ¡Pelo liso, sí! ¡Bolsillo liso, no!'],
  aniversario: ['É hoje! É hoje! Aniversário Guanabelo! Duas mil ofertas e uma porta só! Chegue cedo! Chegue ontem!', 'It’s today! It’s today! The Guanabelo Birthday Sale! Two thousand offers and only one door! Come early! Come yesterday!', '¡Es hoy! ¡Es hoy! ¡Aniversario Guanabelo! ¡Dos mil ofertas y una sola puerta! ¡Llegue temprano! ¡Llegue ayer!'],
};
/** While the birthday gets out of hand. */
export const CAOS: Txt[] = [
  ['Gente, não puxa o cabelo da moça! Tem picanha pra todo mundo!', 'People, stop pulling that lady’s hair! There’s sirloin for everybody!', '¡Gente, no le tiren del pelo a la muchacha! ¡Hay picaña para todos!'],
  ['Senhor de camisa listrada: papel higiênico não é travesseiro. Levanta daí!', 'Sir in the striped shirt: toilet paper is not a pillow. Get up from there!', 'Señor de camisa a rayas: el papel higiénico no es almohada. ¡Levántese de ahí!'],
  ['Quem perdeu uma chinela azul, número trinta e sete: ela está no freezer do frango.', 'Whoever lost a blue flip-flop, size thirty-seven: it is in the chicken freezer.', 'A quien perdió una chancla azul, número treinta y siete: está en el congelador del pollo.'],
];
/** What the crowd shouts: first in the queue, then on the floor of the hall. */
export const NA_FILA: Txt[] = [
  ['Abre! Abre! Abre!', 'Open up! Open up!', '¡Abran! ¡Abran!'],
  ['Eu tô aqui desde ontem!', 'I’ve been here since yesterday!', '¡Estoy aquí desde ayer!'],
  ['Olha a fila, minha gente! Eu cheguei primeiro!', 'There’s a queue, people! I was here first!', '¡Respeten la fila! ¡Yo llegué primero!'],
];
export const GRITOS: Txt[] = [
  ['Eu vi primeiro!', 'I saw it first!', '¡Yo lo vi primero!'],
  ['Ai, meu pé!', 'Ow, my foot!', '¡Ay, mi pie!'],
  ['Larga que é meu!', 'Let go, it’s mine!', '¡Suelta, que es mío!'],
  ['Pega seis! Pega dez! Depois a gente vê onde guarda!', 'Take six! Take ten! We’ll see where to put them later!', '¡Agarra seis! ¡Agarra diez! ¡Después vemos dónde guardarlos!'],
  ['Cuidado com o ovo! Olha o ovo!', 'Mind the eggs! The eggs!', '¡Cuidado con los huevos! ¡Los huevos!'],
  ['Segura aqui que eu vou na picanha!', 'Hold this, I’m going for the sirloin!', '¡Sostén esto, que voy por la picaña!'],
  ['Perdi meu marido! Deixa, depois eu acho!', 'I’ve lost my husband! Never mind, I’ll find him later!', '¡Perdí a mi marido! ¡Déjalo, después lo busco!'],
  ['Não empurra, que eu sou de idade!', 'Don’t push, I’m elderly!', '¡No empujen, que soy de edad!'],
];
/** Flash offers of the beauty week: what it is, how it is shouted, where it lies in the hall, what it costs. Some of them are no bargain at all. */
export interface Relampago { nome: Txt; grito: Txt; u: number; v: number; preco: number; furada?: boolean }
export const RELAMPAGO: Relampago[] = [
  { nome: ['Xampu', 'Shampoo', 'Champú'], grito: ['Xampu, de dezoito por quatro e noventa e nove! No corredor da higiene, corre!', 'Shampoo, down from eighteen to four ninety-nine! In the toiletries aisle, run!', '¡Champú, de dieciocho a cuatro con noventa y nueve! ¡En el pasillo de higiene, corran!'], u: 7.8, v: 3.2, preco: 4.99 },
  { nome: ['Esmalte', 'Nail polish', 'Esmalte'], grito: ['Esmalte a um real! Um real! Do lado do caixa sete!', 'Nail polish for one real! One real! Next to till seven!', '¡Esmalte a un real! ¡Un real! ¡Al lado de la caja siete!'], u: 14.2, v: -7.4, preco: 1 },
  { nome: ['Batom', 'Lipstick', 'Labial'], grito: ['Batom: leve três e pague um! No fundo, pertinho do café!', 'Lipstick: take three, pay for one! At the back, near the coffee!', '¡Labial: lleve tres y pague uno! ¡Al fondo, cerca del café!'], u: -1.8, v: 10.9, preco: 6.9 },
  { nome: ['Perfume', 'Perfume', 'Perfume'], grito: ['Perfume importado diretamente de Caxias, pela metade do preço! Do lado da padaria!', 'Perfume imported straight from Caxias, at half price! Next to the bakery!', '¡Perfume importado directamente de Caxias, a mitad de precio! ¡Al lado de la panadería!'], u: 13.2, v: 10.8, preco: 12.9 },
  { nome: ['Creme de cabelo', 'Hair cream', 'Crema para el pelo'], grito: ['Creme de cabelo, um litro, cinco e noventa! Na frente do açougue!', 'Hair cream, one litre, five ninety! In front of the butcher’s!', '¡Crema para el pelo, un litro, cinco con noventa! ¡Frente a la carnicería!'], u: -9.4, v: 10.9, preco: 5.9 },
  { nome: ['Protetor solar', 'Sunscreen', 'Protector solar'], grito: ['Protetor solar fator noventa pelo preço do fator dez! Lá nas frutas!', 'Factor ninety sunscreen for the price of factor ten! Over by the fruit!', '¡Protector solar factor noventa al precio del factor diez! ¡Allá en las frutas!'], u: -15.4, v: 6.8, preco: 9.9 },
  { nome: ['Tinta de cabelo', 'Hair dye', 'Tinte para el pelo'], grito: ['Tinta de cabelo acaju, duas pelo preço de uma! No corredor da limpeza!', 'Mahogany hair dye, two for the price of one! In the cleaning aisle!', '¡Tinte caoba, dos por el precio de uno! ¡En el pasillo de limpieza!'], u: 3, v: 5, preco: 7.9 },
  { nome: ['Hidratante', 'Body lotion', 'Hidratante'], grito: ['Promoção imperdível! Hidratante, de dez por quinze!', 'Unmissable offer! Body lotion, was ten, now fifteen!', '¡Promoción imperdible! ¡Hidratante, de diez a quince!'], u: 16.6, v: 4.4, preco: 15, furada: true },
  { nome: ['Sabonete', 'Soap', 'Jabón'], grito: ['Leve três sabonetes e pague quatro! Só hoje!', 'Take three soaps and pay for four! Today only!', '¡Lleve tres jabones y pague cuatro! ¡Solo hoy!'], u: 12.3, v: -4.2, preco: 12, furada: true },
  { nome: ['Escova de cabelo', 'Hairbrush', 'Cepillo'], grito: ['Tudo pela metade do dobro! Escova de cabelo, aqui na frente!', 'Everything at half of double! Hairbrushes, right here at the front!', '¡Todo a mitad del doble! ¡Cepillo, aquí al frente!'], u: -12.6, v: -7.8, preco: 14, furada: true },
];
