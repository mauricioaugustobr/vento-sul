// What the people who sell cold drinks in the street call out. Apart from the rest so that tools/voz can read it.
import type { Txt } from '../core/i18n.ts';
const T = (a: string, b: string, c: string): Txt => [a, b, c];
/** On the beach, in the squares and at the sights. */
export const PREGAO: Txt[] = [
  T('Olha o Guaravila! Geladinho, geladinho!', 'Get your Guaravila! Ice cold, ice cold!', '¡Mire el Guaravila! ¡Heladito, heladito!'),
  T('Guaravila e Jesuíno! Tá gelado de doer o dente!', 'Guaravila and Jesuíno! Cold enough to hurt your teeth!', '¡Guaravila y Jesuíno! ¡Tan helados que duelen los dientes!'),
  T('Nesse calor, só um Jesuíno cor-de-rosa salva!', 'In this heat, only a pink Jesuíno can save you!', '¡Con este calor, solo te salva un Jesuíno rosado!'),
  T('Chega mais, freguesia! Matou a sede, ficou feliz!', 'Come closer, folks! No more thirst, no more worries!', '¡Acérquense, clientes! ¡Sin sed se vive feliz!'),
];
export const VALEU: Txt[] = [
  T('Valeu! Volta que tem mais!', 'Thanks! Come back, there’s more!', '¡Gracias! ¡Vuelve, que hay más!'),
  T('Esse tá trincando de gelado. Aproveita!', 'That one’s freezing cold. Enjoy!', 'Ese está heladísimo. ¡Disfrútalo!'),
];
/** Who calls: a man or a woman. */
export const VENDE = ['vendedor', 'vendedora'] as const;
