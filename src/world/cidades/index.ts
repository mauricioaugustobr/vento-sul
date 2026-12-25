// The cities one can travel to. The map of each one is a file of its own, fetched when somebody goes there.
import type { Txt } from '../../core/i18n.ts';
import { SAO_TELMO, usaMapa, type Cidade } from '../map.ts';

export type Modo = 'estrada' | 'onibus' | 'aviao' | 'navio';
export interface Destino {
  id: string; nome: string; uf: string; estado: string; /** where it lies, in degrees: for the map of the country */ lon: number; lat: number;
  /** the line on the postcard, and what is worth seeing */ frase: Txt; ver: Txt; /** ways to get there and away */ modos: Modo[]; carrega: () => Promise<Cidade>;
}
const T = (a: string, b: string, c: string): Txt => [a, b, c];

export const DESTINOS: Destino[] = [
  { id: 'saotelmo', nome: 'São Telmo', uf: 'BR', estado: 'Litoral', lon: -39.9, lat: -18.6, frase: T('Onde o vento sul faz a curva.', 'Where the south wind turns the corner.', 'Donde el viento sur da la vuelta.'), ver: T('Praia, morro, bondinho e torres', 'Beach, hill, cable car and towers', 'Playa, cerro, teleférico y torres'), modos: ['aviao', 'navio', 'estrada', 'onibus'], carrega: async () => SAO_TELMO },
  { id: 'ouroalto', nome: 'Ouro Alto', uf: 'MG', estado: 'Minas Gerais', lon: -43.5, lat: -20.4, frase: T('Subiu a ladeira, ganhou um pão de queijo.', 'Climb the hill, earn a cheese bread.', 'Sube la cuesta y gana un pan de queso.'), ver: T('Igrejas barrocas, ladeiras de pedra e maria-fumaça', 'Baroque churches, stone streets and a steam train', 'Iglesias barrocas, cuestas de piedra y tren de vapor'), modos: ['aviao', 'estrada', 'onibus'], carrega: async () => (await import('./ouroalto.ts')).default },
  { id: 'candangopolis', nome: 'Candangópolis', uf: 'DF', estado: 'Distrito Federal', lon: -47.9, lat: -15.8, frase: T('A cidade que nasceu de uma prancheta.', 'The city born on a drawing board.', 'La ciudad que nació en un tablero.'), ver: T('Congresso, catedral de vitrais, superquadras e céu', 'Parliament, stained-glass cathedral, superblocks and sky', 'Congreso, catedral de vitrales, supermanzanas y cielo'), modos: ['aviao', 'estrada', 'onibus'], carrega: async () => (await import('./candangopolis.ts')).default },
  { id: 'saogaroa', nome: 'São Garoa', uf: 'SP', estado: 'São Paulo', lon: -46.6, lat: -23.5, frase: T('A cidade que não dorme. Cochila no trânsito.', 'The city that never sleeps. It naps in traffic.', 'La ciudad que no duerme. Dormita en el tráfico.'), ver: T('Museu suspenso, Minhocão, Mercadão e prédios sem fim', 'Hanging museum, elevated park, market hall and endless buildings', 'Museo colgante, parque elevado, mercado y edificios sin fin'), modos: ['aviao', 'estrada', 'onibus'], carrega: async () => (await import('./saogaroa.ts')).default },
  { id: 'santaladeira', nome: 'Santa Ladeira', uf: 'BA', estado: 'Bahia', lon: -38.5, lat: -12.9, frase: T('Quem sobe de elevador desce de trio elétrico.', 'Go up by lift, come down dancing.', 'Quien sube en ascensor baja bailando.'), ver: T('Elevador, largo colorido, igreja de ouro, farol e trio elétrico', 'Lift, painted square, golden church, lighthouse and carnival truck', 'Ascensor, plaza pintada, iglesia de oro, faro y camión de carnaval'), modos: ['aviao', 'navio', 'estrada', 'onibus'], carrega: async () => (await import('./santaladeira.ts')).default },
  { id: 'barradoboto', nome: 'Barra do Boto', uf: 'AM', estado: 'Amazonas', lon: -60.0, lat: -3.1, frase: T('Aqui o boto é que é convidado de honra.', 'Where the dolphin is the guest of honour.', 'Donde el delfín es el invitado de honor.'), ver: T('Teatro na floresta, encontro das águas, mercado de ferro e bois de festa', 'Opera house in the forest, meeting of the waters, iron market and festival oxen', 'Teatro en la selva, encuentro de las aguas, mercado de hierro y bueyes de fiesta'), modos: ['aviao', 'navio', 'estrada', 'onibus'], carrega: async () => (await import('./barradoboto.ts')).default },
];
export const destino = (id: string): Destino => DESTINOS.find((d) => d.id === id) ?? DESTINOS[0];
/** Puts the map of a city in place; an unknown name brings São Telmo. */
export async function abreCidade(id: string): Promise<Destino> { const d = destino(id); usaMapa(await d.carrega()); return d; }
/** Distance as the crow flies, in km. */
export function longe(a: Destino, b: Destino): number { const r = Math.PI / 180, c = Math.sin(a.lat * r) * Math.sin(b.lat * r) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.cos((a.lon - b.lon) * r); return Math.round(6371 * Math.acos(Math.min(1, c))); }
