// Christmas in São Telmo. From the first of December until Twelfth Night (6 January, when Brazilians take the tree down) it snows in the city, which it never does otherwise. The player can turn it off.
import type { Txt } from './i18n.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
export const natal = (d = new Date()): boolean => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
/** What the title screen says: Christmas up to the 25th, then the holidays, then the new year. */
export const saudacao = (d = new Date()): Txt => d.getMonth() === 0 ? T('Feliz Ano-Novo!', 'Happy New Year!', '¡Feliz Año Nuevo!') : d.getDate() <= 25 ? T('Feliz Natal!', 'Merry Christmas!', '¡Feliz Navidad!') : T('Boas festas!', 'Happy holidays!', '¡Felices fiestas!');
