// Fan shirts for the forty clubs of the two top divisions of 2026, plus the four that went up for 2027. The game paints them on a pattern of four panels, the way cloth is cut.
// Nothing on them belongs to a club: no badge, name, sponsor or real fan club. Colours and stripes are everybody's; the fan clubs are made up, each one named after something people eat, play or hear where it comes from.
import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RGBAFormat, UnsignedByteType } from 'three';
import MOLDE_ from './molde.json' with { type: 'json' };
import { U } from './materials.ts';
import { LOCAIS, malha, type Local } from './estampas.ts';
import { folhaDico } from './panos-dico.ts';

type Cor = string;
/** What the cloth looks like. Widths in millimetres. */
export type Padrao =
  | { t: 'lisa' }
  /** upright stripes, colours in turn, the first one in the middle; `fio` is a thin line between them */
  | { t: 'listras'; c: Cor[]; w: number; fio?: Cor }
  | { t: 'aros'; c: Cor[]; w: number }
  | { t: 'faixa'; c: Cor; w: number }
  /** bands across the chest, from `y` down */
  | { t: 'peito'; c: [Cor, number][]; y: number }
  | { t: 'giz'; c: Cor; w: number }
  | { t: 'metade'; c: Cor }
  | { t: 'ombros'; c: Cor };
export interface Camisa { id: string; uf: string; cidade: string; /** the bar splits the name into two lines */ nome: string; base: Cor; p: Padrao; gola: Cor; punho?: Cor; tinta: Cor; contorno: Cor; s: Simbolo; /** a number inside the emblem on the back */ n?: string; /** size of the emblem on the chest, millimetres */ t?: number; /** the emblem in the middle of the chest */ meio?: boolean; /** sleeves of another cloth */ manga?: Padrao; /** letters in colours of their own: ink and outline */ letra?: [Cor, Cor] }

const PRETO = '#17181c', BRANCO = '#f4f3ef', VERMELHO = '#c4152c', LISA: Padrao = { t: 'lisa' };
const listras = (w: number, c: Cor[], fio?: Cor): Padrao => ({ t: 'listras', c, w, fio }), aros = (w: number, ...c: Cor[]): Padrao => ({ t: 'aros', c, w }), peito = (y: number, ...c: [Cor, number][]): Padrao => ({ t: 'peito', c, y });
export const CAMISAS: Camisa[] = [
  { id: 'urubu', uf: 'RJ', cidade: 'Rio de Janeiro', nome: 'Urubu|na Laje', base: VERMELHO, p: aros(62, VERMELHO, PRETO), gola: PRETO, tinta: BRANCO, contorno: PRETO, s: 'urubu' },
  { id: 'cartola', uf: 'RJ', cidade: 'Rio de Janeiro', nome: 'Cartola|Tricolor', base: '#7c1534', p: listras(42, ['#7c1534', '#0b6240'], BRANCO), gola: BRANCO, tinta: BRANCO, contorno: '#4d0c20', s: 'cartola' },
  { id: 'fogoro', uf: 'RJ', cidade: 'Rio de Janeiro', nome: 'Torcida|Fogoró', base: '#f7c81e', p: LISA, manga: listras(36, [PRETO, BRANCO]), gola: PRETO, punho: PRETO, tinta: PRETO, contorno: PRETO, letra: [PRETO, BRANCO], s: 'caneca', t: 196, meio: true },
  { id: 'estrela', uf: 'RJ', cidade: 'Rio de Janeiro', nome: 'Alvinegra|da Estrela', base: PRETO, p: listras(36, [PRETO, BRANCO]), gola: PRETO, tinta: BRANCO, contorno: PRETO, s: 'estrela', n: '7', t: 122 },
  { id: 'bacalhau', uf: 'RJ', cidade: 'Rio de Janeiro', nome: 'Bacalhau|de Domingo', base: PRETO, p: { t: 'faixa', c: BRANCO, w: 96 }, gola: PRETO, punho: BRANCO, tinta: BRANCO, contorno: PRETO, s: 'bacalhau' },
  { id: 'macarronada', uf: 'SP', cidade: 'São Paulo', nome: 'Macarronada|Verde', base: '#0b6a3c', p: LISA, gola: BRANCO, punho: BRANCO, tinta: BRANCO, contorno: '#06422a', s: 'garfo' },
  { id: 'garoa', uf: 'SP', cidade: 'São Paulo', nome: 'Garoa|Tricolor', base: BRANCO, p: peito(262, [VERMELHO, 46], [BRANCO, 15], [PRETO, 46]), gola: VERMELHO, punho: PRETO, tinta: VERMELHO, contorno: BRANCO, s: 'guardachuva' },
  { id: 'lotacao', uf: 'SP', cidade: 'São Paulo', nome: 'Lotação|da Leste', base: PRETO, p: { t: 'giz', c: BRANCO, w: 34 }, gola: BRANCO, tinta: BRANCO, contorno: PRETO, s: 'onibus' },
  { id: 'mare', uf: 'SP', cidade: 'Santos', nome: 'Maré|Branca', base: BRANCO, p: LISA, gola: PRETO, punho: PRETO, tinta: PRETO, contorno: BRANCO, s: 'onda' },
  { id: 'linguica', uf: 'SP', cidade: 'Bragança Paulista', nome: 'Linguiça|na Brasa', base: BRANCO, p: { t: 'ombros', c: '#c9182e' }, gola: BRANCO, tinta: '#c9182e', contorno: BRANCO, s: 'linguica' },
  { id: 'girassol', uf: 'SP', cidade: 'Mirassol', nome: 'Girassol|da Rodovia', base: '#f5c91d', p: LISA, gola: '#0d6b3c', punho: '#0d6b3c', tinta: '#0d6b3c', contorno: '#f5c91d', s: 'girassol' },
  { id: 'horizonte', uf: 'SP', cidade: 'Novo Horizonte', nome: 'Horizonte|Aurinegro', base: '#f3c11b', p: listras(48, [PRETO, '#f3c11b']), gola: PRETO, tinta: BRANCO, contorno: PRETO, s: 'horizonte' },
  { id: 'chope', uf: 'SP', cidade: 'Ribeirão Preto', nome: 'Chope|Tricolor', base: '#c8172d', p: peito(262, [BRANCO, 16], [PRETO, 62], [BRANCO, 16]), gola: PRETO, punho: BRANCO, tinta: BRANCO, contorno: PRETO, s: 'chope' },
  { id: 'faixapreta', uf: 'SP', cidade: 'Campinas', nome: 'Faixa|Preta', base: BRANCO, p: { t: 'faixa', c: PRETO, w: 96 }, gola: PRETO, punho: PRETO, tinta: PRETO, contorno: BRANCO, s: 'faixa' },
  { id: 'engrenagem', uf: 'SP', cidade: 'São Bernardo do Campo', nome: 'Engrenagem|do ABC', base: '#f4c21a', p: { t: 'ombros', c: PRETO }, gola: '#f4c21a', tinta: PRETO, contorno: '#f4c21a', s: 'engrenagem' },
  { id: 'trilho', uf: 'SP', cidade: 'Araraquara', nome: 'Trilho|Grená', base: '#701530', p: LISA, gola: BRANCO, punho: BRANCO, tinta: BRANCO, contorno: '#430b1d', s: 'trilho' },
  { id: 'laranja', uf: 'SP', cidade: 'Limeira', nome: 'Laranja|Alvinegra', base: BRANCO, p: listras(54, [BRANCO, PRETO]), gola: PRETO, tinta: '#f58a1f', contorno: PRETO, s: 'laranja' },
  { id: 'queijo', uf: 'MG', cidade: 'Belo Horizonte', nome: 'Queijo|Azul', base: '#1d4db3', p: LISA, gola: BRANCO, punho: BRANCO, tinta: BRANCO, contorno: '#102c6b', s: 'queijo' },
  { id: 'cafe', uf: 'MG', cidade: 'Belo Horizonte', nome: 'Café|com Leite', base: BRANCO, p: listras(45, [BRANCO, PRETO]), gola: PRETO, tinta: BRANCO, contorno: PRETO, s: 'xicara' },
  { id: 'jabuticaba', uf: 'MG', cidade: 'Belo Horizonte', nome: 'Jabuticaba|Verde', base: '#0d6e3b', p: listras(46, ['#0d6e3b', PRETO]), gola: BRANCO, tinta: BRANCO, contorno: PRETO, s: 'jabuticaba' },
  { id: 'sino', uf: 'MG', cidade: 'São João del-Rei', nome: 'Sino|das Gerais', base: BRANCO, p: { t: 'metade', c: PRETO }, gola: PRETO, punho: PRETO, tinta: BRANCO, contorno: PRETO, s: 'sino' },
  { id: 'chimarrao', uf: 'RS', cidade: 'Porto Alegre', nome: 'Chimarrão|Tricolor', base: '#2b8fd2', p: listras(43, ['#2b8fd2', PRETO], BRANCO), gola: PRETO, tinta: BRANCO, contorno: PRETO, s: 'cuia' },
  { id: 'churrasco', uf: 'RS', cidade: 'Porto Alegre', nome: 'Churrasco|Colorado', base: '#cb1a2c', p: LISA, gola: BRANCO, punho: BRANCO, tinta: BRANCO, contorno: '#7d0d1a', s: 'espeto' },
  { id: 'uva', uf: 'RS', cidade: 'Caxias do Sul', nome: 'Uva Verde|da Serra', base: '#12804a', p: listras(40, ['#12804a', BRANCO]), gola: '#12804a', tinta: BRANCO, contorno: '#0a4f2d', s: 'uva' },
  { id: 'ventania', uf: 'PR', cidade: 'Curitiba', nome: 'Ventania|Rubro-negra', base: '#c2142a', p: listras(62, ['#c2142a', PRETO]), gola: PRETO, tinta: BRANCO, contorno: PRETO, s: 'vento' },
  { id: 'pinhao', uf: 'PR', cidade: 'Curitiba', nome: 'Pinhão|Alviverde', base: BRANCO, p: peito(262, ['#0c6b3a', 50], [BRANCO, 34], ['#0c6b3a', 50]), gola: '#0c6b3a', punho: '#0c6b3a', tinta: '#0c6b3a', contorno: BRANCO, s: 'araucaria' },
  { id: 'fumaca', uf: 'PR', cidade: 'Ponta Grossa', nome: 'Maria|Fumaça', base: PRETO, p: listras(58, [PRETO, BRANCO]), gola: BRANCO, tinta: BRANCO, contorno: PRETO, s: 'trem' },
  { id: 'pevermelho', uf: 'PR', cidade: 'Londrina', nome: 'Pé|Vermelho', base: '#57aee2', p: listras(44, ['#57aee2', BRANCO]), gola: '#2f7fb8', tinta: '#b23c25', contorno: BRANCO, s: 'pe' },
  { id: 'cancao', uf: 'PR', cidade: 'Maringá', nome: 'Canção|Tricolor', base: PRETO, p: peito(262, ['#cc1c2e', 46], [BRANCO, 46]), gola: '#cc1c2e', punho: '#cc1c2e', tinta: BRANCO, contorno: PRETO, s: 'nota' },
  { id: 'coracao', uf: 'SC', cidade: 'Chapecó', nome: 'Coração|do Oeste', base: '#14894b', p: LISA, gola: BRANCO, punho: BRANCO, tinta: BRANCO, contorno: '#0a5a30', s: 'coracao' },
  { id: 'lampiao', uf: 'SC', cidade: 'Criciúma', nome: 'Lampião|da Mina', base: '#f6c61c', p: peito(262, [PRETO, 36], [BRANCO, 36], [PRETO, 36]), gola: PRETO, punho: PRETO, tinta: PRETO, contorno: '#f6c61c', s: 'lampiao' },
  { id: 'tainha', uf: 'SC', cidade: 'Florianópolis', nome: 'Tainha|Azul', base: '#1b7dc4', p: listras(38, ['#1b7dc4', BRANCO]), gola: '#1b7dc4', tinta: BRANCO, contorno: '#0f4c7d', s: 'tainha' },
  { id: 'dende', uf: 'BA', cidade: 'Salvador', nome: 'Dendê|Tricolor', base: BRANCO, p: listras(40, [BRANCO, '#1c56b4', '#d01f30']), gola: '#1c56b4', punho: '#d01f30', tinta: BRANCO, contorno: '#12356f', s: 'berimbau' },
  { id: 'pimenta', uf: 'BA', cidade: 'Salvador', nome: 'Pimenta|Rubro-negra', base: '#c4152a', p: aros(92, PRETO, '#c4152a'), gola: '#c4152a', tinta: BRANCO, contorno: PRETO, s: 'pimenta' },
  { id: 'frevo', uf: 'PE', cidade: 'Recife', nome: 'Frevo|Rubro-negro', base: VERMELHO, p: aros(44, VERMELHO, PRETO), gola: '#f2b912', punho: '#f2b912', tinta: '#f7c41e', contorno: PRETO, s: 'sombrinha' },
  { id: 'boloderolo', uf: 'PE', cidade: 'Recife', nome: 'Bolo|de Rolo', base: '#c9182c', p: listras(46, ['#c9182c', BRANCO]), gola: '#c9182c', tinta: BRANCO, contorno: '#7f0c1b', s: 'rolo' },
  { id: 'maracatu', uf: 'PE', cidade: 'Recife', nome: 'Maracatu|Tricolor', base: BRANCO, p: aros(48, PRETO, BRANCO, '#c4172a'), gola: BRANCO, tinta: BRANCO, contorno: PRETO, s: 'alfaia' },
  { id: 'jangada', uf: 'CE', cidade: 'Fortaleza', nome: 'Jangada|Alvinegra', base: BRANCO, p: listras(68, [BRANCO, PRETO]), gola: BRANCO, punho: PRETO, tinta: BRANCO, contorno: PRETO, s: 'jangada' },
  { id: 'baiao', uf: 'CE', cidade: 'Fortaleza', nome: 'Baião|de Três', base: '#1b3f95', p: aros(46, '#1b3f95', '#cb1b2d', BRANCO), gola: '#cb1b2d', punho: '#1b3f95', tinta: BRANCO, contorno: '#10275f', s: 'sanfona' },
  { id: 'sururu', uf: 'AL', cidade: 'Maceió', nome: 'Sururu|Alvirrubro', base: BRANCO, p: listras(62, [BRANCO, '#cc1b2d']), gola: '#cc1b2d', tinta: BRANCO, contorno: '#8a0e1d', s: 'sururu' },
  { id: 'acai', uf: 'PA', cidade: 'Belém', nome: 'Açaí|com Farinha', base: '#15274f', p: LISA, gola: BRANCO, punho: BRANCO, tinta: BRANCO, contorno: '#0a1530', s: 'acai' },
  { id: 'viola', uf: 'MT', cidade: 'Cuiabá', nome: 'Viola|Dourada', base: '#f0b41b', p: { t: 'ombros', c: '#0d6a3b' }, gola: '#f0b41b', tinta: '#0d6a3b', contorno: '#f0b41b', s: 'viola' },
  { id: 'pamonha', uf: 'GO', cidade: 'Goiânia', nome: 'Pamonha|Esmeralda', base: '#0a7a46', p: listras(50, ['#0a7a46', '#08683b']), gola: BRANCO, punho: BRANCO, tinta: '#f8d552', contorno: '#064527', s: 'milho' },
  { id: 'empadao', uf: 'GO', cidade: 'Goiânia', nome: 'Empadão|Vermelho', base: '#c81a2c', p: peito(262, [BRANCO, 64]), gola: BRANCO, tinta: BRANCO, contorno: '#7d0e1c', s: 'empadao' },
  { id: 'pequi', uf: 'GO', cidade: 'Goiânia', nome: 'Pequi|Rubro-negro', base: PRETO, p: listras(33, [PRETO, '#c3162a']), gola: '#c3162a', tinta: '#f7c727', contorno: PRETO, s: 'pequi' },
];
/** Shirts nobody can buy: the supermarket gives them to whoever gets through its two great days (game/desafios.ts). */
export const BRINDES: Camisa[] = [
  { id: 'beleza', uf: 'RJ', cidade: 'Guanabela', nome: 'Semana|da Beleza', base: '#f0559a', p: LISA, gola: '#ffe100', punho: '#ffe100', tinta: '#ffffff', contorno: '#a3125a', letra: ['#ffe100', '#a3125a'], s: 'esmalte', t: 190, meio: true },
  { id: 'aniversario', uf: 'RJ', cidade: 'Guanabela', nome: 'Sobrevivi ao|Aniversário', base: '#ffe100', p: peito(262, ['#d8071f', 74]), gola: '#d8071f', punho: '#d8071f', tinta: '#17181c', contorno: '#ffffff', letra: ['#d8071f', '#ffffff'], s: 'carrinho', t: 190, meio: true },
];
export const camisa = (id: string): Camisa | undefined => CAMISAS.find((q) => q.id === id) ?? BRINDES.find((q) => q.id === id);

// ---------------------------------------------------------------- emblems, on a grid of 48
const roda = (n: number, f: (a: number, i: number) => string) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2, i)).join(''), F = (v: number) => v.toFixed(2), disco = (x: number, y: number, r: number) => `M${F(x - r)} ${F(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, ponto = (x: number, y: number, r: number, a: number) => `${F(x + Math.sin(a) * r)} ${F(y - Math.cos(a) * r)}`;
/** Filled shapes (holes by the even-odd rule), then lines with their width; a third part gives a piece a colour of its own. */
const SIMBOLOS = {
  esmalte: ['M19 2H29L31 20H17ZM15 21H33C38 21 40 24 40 28V39C40 43.5 37 46 33 46H15C11 46 8 43.5 8 39V28C8 24 10 21 15 21Z', 'M14.5 28V38.5|-3', 'M41 6L43 10M45.5 13L41.5 14M36 3L36.500 7|2.4'],
  carrinho: ['M11 12H45L40.5 30H15.5Z', 'M2.5 6H8L15.5 35H39|3.6', 'M20 12.5L21.5 29.5M28 12.5V29.5M36 12.5L34.500 29.5M12.500 18H43.500M14 24H42|-1.9', disco(18.5, 41.5, 3.7) + disco(36, 41.5, 3.7)],
  estrela: ['M' + Array.from({ length: 10 }, (_, i) => ponto(24, 26, i % 2 ? 8.8 : 22.5, (i * Math.PI) / 5)).join('L') + 'Z'],
  caneca: ['M7 17H33V42.5A3.5 3.5 0 0 1 29.5 46H10.5A3.5 3.5 0 0 1 7 42.5Z', 'M34 22H38.5C42 22 43.5 25 43.5 30S42 38.5 38.5 38.5H34|4', 'M5 19.5C1.5 16 3.5 9.5 9 10C10 3.5 18 2 21.5 6.5C26 2.5 33.5 5 33.5 10.5C38.5 11.5 38.5 18 34.5 20C33 22.5 30 22.5 28.5 20.5C26.5 23.5 22 23.5 20 20.5C17 24 12.5 23.5 11 20.5C9 22 6 21.5 5 19.5Z||#f4f3ef', 'M' + Array.from({ length: 10 }, (_, i) => ponto(20, 34.4, i % 2 ? 3.9 : 10, (i * Math.PI) / 5)).join('L') + 'Z||#f4f3ef'],
  urubu: ['M1 15C8 10 16 12 22 21L24 17.5L26 21C32 12 40 10 47 15C42 15.5 39 17.5 37 20.5L34.5 20L34.5 24L31 23.5L30.5 27.5L27 27.5L29.5 36L24 33.5L18.5 36L21 27.5L17.5 27.5L17 23.5L13.5 24L13.5 20L11 20.5C9 17.5 6 15.5 1 15Z'],
  cartola: ['M12 7C20 9.5 28 9.5 36 7L33.6 31C39 31.5 43 33 45 35.5C40 42 8 42 3 35.5C5 33 9 31.5 14.4 31ZM14 24.5L14.6 30C21 32 27 32 33.4 30L34 24.5C27 26.6 21 26.6 14 24.5Z'],
  bacalhau: ['M2 26C7 18 16 15.5 27 18.5L34 21L45.5 12.5C42.5 20 42.5 30 45.5 37.5L34 30C25 36.5 9 36.5 2 26Z' + disco(9.6, 24.4, 1.6), 'M11.5 15.5L17 9.5L19.5 15.2ZM21 15.3L26 9L28.5 16.5ZM30 17.3L34.5 12.5L36 17.5ZM19 36.5L25 41.5L27 35ZM5 31.5C4 33.5 4 35.5 5.2 37.5L6.8 36.8C6 35.2 6.2 33.8 7 32.4Z', 'M15.5 19.5C17.5 23.5 17.5 28 15.5 32M19 26H33|-1.8'],
  garfo: ['M15 3H18V15H22.5V3H25.5V15H30V3H33V17C33 21.5 30.5 24 27 25V45H21V25C17.5 24 15 21.5 15 17Z', 'M9 29C15 24.5 33 24.5 39 29M8 34C15 29.5 33 29.5 40 34M11 39C17 35 31 35 37 39|2.8'],
  guardachuva: ['M24 5C12 5 4 13.5 3 24C6.5 21 11 21 13.8 24.2C16.6 21 20 20.6 22.6 23V38.5A3.1 3.1 0 0 1 16.4 38.5H13.4A6.1 6.1 0 0 0 25.6 38.5V23C28 20.6 31.4 21 34.2 24.2C37 21 41.5 21 45 24C44 13.5 36 5 24 5Z', 'M8 30L6 36M33 30L31 36M41 30L39 36M36 39L34.5 44|2.2'],
  onibus: ['M7 9H37C41 9 44 13 44 18V35H41A5.5 5.5 0 0 0 30 35H19A5.5 5.5 0 0 0 8 35H4V12A3 3 0 0 1 7 9ZM7.5 14V22H15V14ZM18 14V22H25.5V14ZM28.5 14V22H36V14ZM38.5 14V26H41V18C41 16 40 14.5 38.5 14Z', disco(13.5, 36, 3.4) + disco(35.5, 36, 3.4)],
  onda: ['M2 36C9 35 10 13 27 9C38 7 46 14 45 23C42 18 36 17 32.5 20C28 24 32 32 46 33V42H2Z', 'M7 22C10 15 15 10 22 7|2'],
  linguica: ['', 'M10 22C12 11 23 7 31 12.5|10.5', 'M17.5 36C26 41.5 37 37.5 39 27.5|10.5', 'M31 12.5C38 16 41 21 39 27.5M10 22L6.5 26.5M10 22L5 21.5M17.5 36L12.5 35M17.5 36L13.5 39.5|2.6', 'M15 15.5L18.5 18M22 11.5L24 15.5M24 34.5L25 38.8M31 31.5L34 35|-1.9'],
  girassol: [roda(14, (a) => `M${ponto(24, 24, 9.5, a - 0.2)}Q${ponto(24, 24, 18, a - 0.24)} ${ponto(24, 24, 22.5, a)}Q${ponto(24, 24, 18, a + 0.24)} ${ponto(24, 24, 9.5, a + 0.2)}Z`), disco(24, 24, 7.6)],
  horizonte: ['M10 28A14 14 0 0 1 38 28Z', 'M3 32.5H45M8 37.5H40M15 42.5H33|2.8', [-1.25, -0.75, -0.25, 0.25, 0.75, 1.25].map((a) => `M${ponto(24, 28, 17, a)}L${ponto(24, 28, 22.5, a)}`).join('') + '|2.6'],
  chope: ['M10 17H31V43A2 2 0 0 1 29 45H12A2 2 0 0 1 10 43ZM14 22V40H16.6V22ZM19.2 22V40H21.8V22ZM24.4 22V40H27V22Z', 'M32 21H36C39.5 21 41 24 41 28.5S39.5 36 36 36H32|3.6', 'M8 19C5 15 8 9.5 13 10C15 4 25 3.5 27.5 9C32.5 8 35.5 13.5 33 18.5Z'],
  faixa: ['M2 17C16 20 32 20 46 17V26C32 29 16 29 2 26ZM18.5 15.5H29.5V30H18.5ZM19 29L8 43L16.5 46L24 30ZM29 29L40 43L31.5 46L24 30Z'],
  engrenagem: ['M' + roda(10, (a) => `${ponto(24, 24, 17.6, a - 0.21)}L${ponto(24, 24, 22.8, a - 0.13)}L${ponto(24, 24, 22.8, a + 0.13)}L${ponto(24, 24, 17.6, a + 0.21)}L`).slice(0, -1) + 'Z' + disco(24, 24, 7.5)],
  trilho: ['M19 3H22.2L15 45H8.5ZM25.8 3H29L39.5 45H33Z', 'M16 9H32M14.5 16H33.5M12 24.5H36M9 34.5H39|3'],
  laranja: [disco(24, 25, 21) + disco(24, 25, 18.4), roda(8, (a) => `M${ponto(24, 25, 3, a + 0.39)}L${ponto(24, 25, 15.6, a + 0.13)}Q${ponto(24, 25, 17.2, a + 0.39)} ${ponto(24, 25, 15.6, a + 0.66)}Z`)],
  queijo: ['M3 27L31 9C39 11 45 18 45.5 27ZM3 30H45.5V42H3Z' + disco(27, 21, 3.2) + disco(37, 20.5, 2) + disco(12, 36, 2.8) + disco(24, 37, 2) + disco(35, 35.4, 3)],
  xicara: ['M6 18H33V29C33 36 28 40 19.5 40S6 36 6 29Z', 'M34 21H37.5C41 21 42.5 23.5 42.5 26.5S41 33 34 33|3.2', 'M4 44H36|3.2', 'M13 14C10.5 11 15.5 8.5 13 4.5M20 14C17.5 11 22.5 8.5 20 4.5M27 14C24.5 11 29.5 8.5 27 4.5|2.2'],
  jabuticaba: ['M20.4 2H27.6L29 46H19Z', disco(14.4, 11, 5.3) + disco(33.4, 8.6, 4.8) + disco(35, 20.4, 5.8) + disco(12.6, 23.6, 6), disco(34.4, 33.4, 6) + disco(14, 37, 5.6), 'M10.4 9.4L12 7.6M31.6 17.6L33 15.8M9 21.4L10.6 19.6M31 30.4L32.6 28.4|-1.6'],
  sino: ['M24 3A3.6 3.6 0 0 1 27.6 7C35 9 37.4 16 37.4 24.5C37.4 31 40 34 43.5 37.5H4.5C8 34 10.6 31 10.6 24.5C10.6 16 13 9 20.4 7A3.6 3.6 0 0 1 24 3Z', 'M18.5 40H29.5A5.5 5.5 0 0 1 18.5 40Z', 'M3 17C3 11 6 6 10 3.5M45 17C45 11 42 6 38 3.5|2.4'],
  cuia: ['M13 11.5H36V16H13ZM14.6 18H34.4C34 22.5 39 26 39 33.4C39 41.5 32 45.8 24.5 45.8S10 41.5 10 33.4C10 26 15 22.5 14.6 18Z', 'M28 10.5L34 2.5L41 4|3.2'],
  espeto: ['M14.5 22.5L22 15L30 23L22.5 30.5ZM5.5 31.5L13 24L21 32L13.5 39.5ZM23.5 13.5L31 6L39 14L31.5 21.5Z', 'M3.5 44.5L45 3|2.4'],
  uva: [[[14, 18], [23.5, 18], [33, 18], [18.7, 26.2], [28.3, 26.2], [23.5, 34.4], [23.5, 42]].map(([x, y], i) => disco(x, y, i === 6 ? 3.6 : 4.7)).join(''), 'M24 11C28 4 37 3 42 7C39 13 30 15 24 11Z', 'M23.5 13V4|2.4'],
  vento: ['', 'M4 17H28A6 6 0 1 0 22 11M4 25H37A6.5 6.5 0 1 1 30.5 31.5M4 33H20A5.5 5.5 0 1 1 14.5 38.5|4.2'],
  araucaria: ['M22 46L22.8 6H25.2L26 46Z', 'M24 27C14 28.5 7 25 4.5 15.5M24 27C34 28.5 41 25 43.5 15.5M24 19.5C17.5 20.5 12.5 17.5 11 10.5M24 19.5C30.5 20.5 35.5 17.5 37 10.5|3', disco(4.6, 14.4, 3.7) + disco(43.4, 14.4, 3.7) + disco(11, 9.4, 3.5) + disco(37, 9.4, 3.5) + disco(24, 5, 4.2) + disco(17.6, 5.6, 2.6) + disco(30.4, 5.6, 2.6)],
  trem: ['M4.5 19H27V33H4.5ZM9.6 19V13.5H7.4V9H17V13.5H14.8V19ZM19.6 19V15.4H25V19Z', 'M27 8H46V12H44V33H27ZM31.4 15V22.6H39.6V15Z', 'M2.5 34H46V37H2.5Z', disco(10, 40.4, 5) + disco(10, 40.4, 1.5) + disco(22.4, 40.4, 5) + disco(22.4, 40.4, 1.5), disco(37, 39.6, 6) + disco(37, 39.6, 1.8), disco(16.6, 4.8, 2.5), disco(22.4, 3.6, 3.1)],
  pe: ['M17 45C10 45 9 38 11.5 31.5C13.5 26 11 22 12 17.5C13.5 11.5 29.5 11 32 18C34 24 28 28 27 34C26 40.5 24 45 17 45Z', [[13.6, 8.4, 2.6], [20, 6, 2.8], [26.4, 6.4, 2.7], [32, 9, 2.6], [36.6, 13.4, 3.4]].map(([x, y, r]) => disco(x, y, r)).join('')],
  nota: ['M17 9L41 3V33A6.6 5.4 0 1 1 36.6 28.2V13.2L21.4 17V38.6A6.6 5.4 0 1 1 17 33.8Z'],
  coracao: ['M24 44C10 33 3 25.5 3 16.5C3 9.5 8 5 13.6 5C18 5 21.8 7.4 24 11.4C26.2 7.4 30 5 34.4 5C40 5 45 9.5 45 16.5C45 25.5 38 33 24 44Z'],
  lampiao: ['M17 12H31V16.5H17ZM14 18.5H34L36.5 37H11.5ZM18 22L16.4 33.5H31.6L30 22ZM11 39H37V45H11Z', 'M24 23C27.5 27 28 29 27 31.4C26 33.2 22 33.2 21 31.4C20 29 20.5 27 24 23Z', 'M14.5 13A9.6 9.6 0 0 1 33.5 13|2.6'],
  tainha: ['M2 25C10 12 26 11 36 22.5L46 14C44 21 44 28 46 35L36 27C26 38 10 38 2 25Z' + disco(11, 23, 1.7), 'M18 17C20.5 22 20.5 28 18 33M22 13.5L27 7L30 14.5|2'],
  berimbau: ['', 'M11 4C33 12 38 32 23 46|3.4', 'M11.5 4.5L22.5 45.5|1.3', disco(30.5, 34, 6.2), 'M37 14L45 24|2.6'],
  pimenta: ['M31 13C38 15 40.5 24 34.5 33C28 42.5 14 45.5 4 40C14 39 19 33.5 21 26C23 18 26 12.5 31 13ZM28 25C26.5 31 22.5 35.5 17 38', 'M32 12.5C31.5 7.5 35 4.5 40.5 4.5|3.4'],
  sombrinha: ['M24 6C13 6 5 13 3.5 23C10 20.5 17 19.6 24 19.6S38 20.5 44.5 23C43 13 35 6 24 6ZM18 8.6C15.5 12 14 16 13.6 19.6L19 19C19.2 15 20 11 21.5 7.8ZM30 8.6C32.5 12 34 16 34.4 19.6L29 19C28.8 15 28 11 26.5 7.8Z', 'M24 3V7M24 20V42|2.6', 'M19 42H29|3.4'],
  rolo: ['', 'M25 26.5C22 28.5 18.5 25 20.5 21C23.5 15.5 32.5 17 34 24C36 33 26 38.5 18.5 35C8.5 30.5 8.5 16 17.5 9.5C27.5 3 41 8.5 44 21|4.4', 'M44 21C45 31 40 41 30 44.5|4.4'],
  alfaia: ['M9 12.5C9 5 39 5 39 12.5V36C39 43.5 9 43.5 9 36ZM12.5 12.5C14 16 34 16 35.5 12.5C34 9 14 9 12.5 12.5Z', 'M10 19.5L15.5 37L20 21.5L24 38.5L28 21.5L32.5 37L38 19.5M9.4 17.4C14 21 34 21 38.6 17.4|-1.9', 'M41 3L30 11|3'],
  jangada: ['M15 3C33 9 42 21 43.5 34H15ZM4 37H46L40.5 44H9.5Z', 'M12 3V36M12 16L4 28|2.4'],
  sanfona: ['M3 8H13V40H3ZM35 8H45V40H35ZM5.6 12V15.4H10.4V12ZM5.6 18V21.4H10.4V18ZM5.6 24V27.4H10.4V24ZM5.6 30V33.4H10.4V30Z' + disco(40, 14, 1.7) + disco(40, 20.6, 1.7) + disco(40, 27.4, 1.7) + disco(40, 34, 1.7), 'M16 11V37M20 8.5V39.5M24 11V37M28 8.5V39.5M32 11V37|2.6'],
  sururu: ['M6 41C0 26 12 6 38 4C46 12 44 27 32 36C23 42.5 12 45 6 41Z', 'M34 9C22 13 13 24 10 37M38.5 15C28 19 19 27 14.5 38.5M39 23C32 25 25 31 20.5 38|-1.9'],
  acai: ['M4 23H44C44 33 37 40 30 41.5V45H18V41.5C11 40 4 33 4 23Z', disco(13, 17.5, 3.6) + disco(21, 16, 4.2) + disco(29.4, 16.6, 4) + disco(36.6, 18, 3.2) + disco(17.4, 10.4, 3.4) + disco(25.4, 9, 3.6) + disco(33, 10.6, 3)],
  viola: ['M20.8 9H27.2V24C33 24 36.5 27 35.4 32C34.8 35 37.5 36.5 36 41C34 46.6 14 46.6 12 41C10.5 36.5 13.2 35 12.6 32C11.5 27 15 24 20.8 24ZM17 2H31L29 10H19Z' + disco(24, 33, 2.6), 'M24 10V31M24 36V42|-1'],
  milho: ['M24 2C31 7 33.5 19 31 34H17C14.5 19 17 7 24 2ZM14.6 19C6 26 9 40 23 46C18 38 15.5 30 14.6 19ZM33.4 19C42 26 39 40 25 46C30 38 32.5 30 33.4 19Z', 'M20.6 8V33M24 4V34M27.4 8V33M17 14H31M16.4 20H31.6M16.6 26H31.4|-1.3'],
  empadao: ['M5 22C5 11 43 11 43 22L44.5 25H3.5ZM6 27.5H42L37 42.5H11Z', 'M17 15.5L15 20.5M24 14V20M31 15.5L33 20.5|-1.9', 'M16 9C14 6.5 18 5 16 2M24 8.5C22 6 26 4.5 24 1.5M32 9C30 6.5 34 5 32 2|1.9'],
  pequi: ['M24 5C36 5 44 14 44 25.5C44 37 35.5 45 24 45S4 37 4 25.5C4 14 12 5 24 5ZM24 11C15.5 11 9.6 17.5 9.6 25.5S15.5 39.4 24 39.4S38.4 33.5 38.4 25.5S32.5 11 24 11Z', 'M24 15.5C30 15.5 33.6 20 33.6 25.4S30 35 24 35S14.4 30.8 14.4 25.4S18 15.5 24 15.5Z', 'M24 5C23.5 3.5 24.5 2 27 1|2.4'],
} satisfies Record<string, string[]>;
export type Simbolo = keyof typeof SIMBOLOS;

type C2 = CanvasRenderingContext2D;
const caminhos = new Map<Simbolo, { p: Path2D; w: number; cor?: Cor }[]>();
const traco = (s: Simbolo) => { let l = caminhos.get(s); if (!l) { l = SIMBOLOS[s].filter(Boolean).map((q) => { const [d, w, cor] = q.split('|'); return { p: new Path2D(d), w: w ? +w : 0, cor }; }); caminhos.set(s, l); } return l; };
/** An emblem `t` wide around a point, with an outline that keeps it readable on any stripe. */
export function simbolo(c: C2, s: Simbolo, x: number, y: number, t: number, tinta: Cor, contorno: Cor | null) {
  const L = traco(s), k = t / 48; c.save(); c.translate(x - t / 2, y - t / 2); c.scale(k, k); c.lineJoin = c.lineCap = 'round'; if (contorno) { c.strokeStyle = c.fillStyle = contorno; for (const { p, w, cor } of L) { if (w < 0 || (cor && L[0].p !== p && s === 'caneca' && p === L[L.length - 1].p)) continue; c.lineWidth = w + 6.4; c.stroke(p); if (!w) { c.fill(p, 'nonzero'); c.fill(p, 'evenodd'); } } }
  for (const { p, w, cor } of L) { c.strokeStyle = c.fillStyle = cor || tinta; if (cor && contorno && !w && p !== L[L.length - 1].p) { c.save(); c.strokeStyle = contorno; c.lineWidth = 3; c.stroke(p); c.restore(); } if (w > 0) { c.lineWidth = w; c.stroke(p); } else if (!w) c.fill(p, 'evenodd'); } if (contorno) c.strokeStyle = contorno; else c.globalCompositeOperation = 'destination-out'; for (const { p, w } of L) if (w < 0) { c.lineWidth = -w; c.stroke(p); } c.restore();
}

// ---------------------------------------------------------------- cloth, in millimetres from the middle of the panel and from the top of the shoulder
const MOLDE = MOLDE_ as unknown as Record<string, [number, number][]>, MEIO = 320, ALTO = [760, 760, 300, 300];
function estampa(c: C2, q: Camisa, painel: number, A: number, H: number) {
  const manga = painel > 1, p = manga && q.manga ? q.manga : q.p; if (p.t === 'listras') { const n = p.c.length, m = Math.ceil(A / p.w) + 1; for (let i = -m; i <= m; i++) { c.fillStyle = p.c[((i % n) + n) % n]; c.fillRect((i - 0.5) * p.w, 0, p.w + 0.4, H); } if (p.fio) { c.fillStyle = p.fio; for (let i = -m; i <= m; i++) c.fillRect((i - 0.5) * p.w - 4, 0, 8, H); } }
  else if (p.t === 'aros') { const n = p.c.length; for (let i = 0; i * p.w < H; i++) { c.fillStyle = p.c[i % n]; c.fillRect(-A, i * p.w, 2 * A, p.w + 0.4); } } else if (p.t === 'giz') { c.fillStyle = p.c; for (let x = 0; x < A; x += p.w) { c.fillRect(x - 2.2, 0, 4.4, H); if (x) c.fillRect(-x - 2.2, 0, 4.4, H); } }
  else if (p.t === 'ombros') { c.fillStyle = p.c; if (manga) c.fillRect(-A, 0, 2 * A, H); else { c.beginPath(); c.moveTo(-A, -10); c.lineTo(A, -10); c.lineTo(A, 215); c.quadraticCurveTo(110, 165, 0, 150); c.quadraticCurveTo(-110, 165, -A, 215); c.fill(); } }
  else if (manga) return; else if (p.t === 'peito') { if (painel) return; let y = p.y; for (const [k, h] of p.c) { c.fillStyle = k; c.fillRect(-A, y, 2 * A, h); y += h; } } else if (p.t === 'metade') { c.fillStyle = p.c; if (painel) c.fillRect(-A, 0, A, H); else c.fillRect(0, 0, A, H); }
  else if (p.t === 'faixa') { const s = painel ? -1 : 1, x0 = -215 * s, x1 = 235 * s, y0 = 30, y1 = 720, l = Math.hypot(x1 - x0, y1 - y0), nx = ((y1 - y0) / l) * p.w * 0.5, ny = (-(x1 - x0) / l) * p.w * 0.5; c.fillStyle = p.c; c.beginPath(); c.moveTo(x0 + nx, y0 + ny); c.lineTo(x1 + nx, y1 + ny); c.lineTo(x1 - nx, y1 - ny); c.lineTo(x0 - nx, y0 - ny); c.fill(); }
}
const linha = (c: C2, L: [number, number][] | undefined, cor: Cor, w: number) => { if (!L?.length) return; c.strokeStyle = cor; c.lineWidth = w * 2; c.lineJoin = 'round'; c.lineCap = 'butt'; c.beginPath(); L.forEach(([x, y], i) => (i ? c.lineTo(x * 1000, y * 1000) : c.moveTo(x * 1000, y * 1000))); c.stroke(); };
/** Letters along an arc (r = 0: straight), as large as fits. */
function letras(c: C2, t: string, y: number, larg: number, alto: number, r: number, tinta: Cor, contorno: Cor) {
  const f = (s: number) => `700 ${s}px 'Barlow Condensed','Fira Sans Condensed','Arial Narrow',sans-serif`; c.font = f(100); const s = Math.min(alto, (larg / c.measureText(t).width) * 100); c.font = f(s); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.lineWidth = Math.max(9, s * 0.17);
  const w = c.measureText(t).width, poe = (g: (k: string) => void) => { if (!r) { g(t); return; } let x = -w / 2; for (const k of t) { const a = c.measureText(k).width, q = (x + a / 2) / r; c.save(); c.translate(Math.sin(q) * r, (1 - Math.cos(q)) * r); c.rotate(q); g(k); c.restore(); x += a; } }; c.save(); c.translate(0, y); c.strokeStyle = contorno; poe((k) => c.strokeText(k, 0, 0)); c.fillStyle = tinta; poe((k) => c.fillText(k, 0, 0)); c.restore();
}
function costas(c: C2, q: Camisa) {
  const [a, b] = q.nome.toUpperCase().split('|'); const [t, o] = q.letra ?? [q.tinta, q.contorno]; letras(c, a, 188, 300, 68, 620, t, o); letras(c, b, 264, 330, 82, 0, t, o); simbolo(c, q.s, 0, 366, 164, q.tinta, q.contorno); if (q.n) { c.fillStyle = q.contorno; c.font = `700 78px 'Barlow Condensed','Arial Narrow',sans-serif`; c.textAlign = 'center'; c.fillText(q.n, 0, 403); } letras(c, q.cidade.toUpperCase(), 486, 260, 30, 0, t, o);
}
function pano(c: C2, q: Camisa | Local, painel: number) {
  if ('desenha' in q) {
    c.fillStyle = q.base; c.fillRect(-MEIO, 0, 2 * MEIO, ALTO[painel]);
    const borda = MOLDE[(painel < 2 ? 'gola' : 'punho') + painel];
    // Double binding with a narrow line of contrasting thread.
    linha(c, borda, q.gola, 25);
    linha(c, borda, q.filete, 18);
    linha(c, borda, q.gola, 14);
    c.setLineDash([3, 3]); linha(c, borda, 'rgba(255,255,255,.36)', 5); c.setLineDash([]);
    if (painel < 2) q.desenha(c, painel);
    return;
  }
  const H = ALTO[painel]; c.fillStyle = q.base; c.fillRect(-MEIO, 0, 2 * MEIO, H); estampa(c, q, painel, MEIO, H); if (painel < 2) linha(c, MOLDE['gola' + painel], q.gola, 21); else if (q.punho) linha(c, MOLDE['punho' + painel], q.punho, 22); if (painel === 0) simbolo(c, q.s, q.meio ? 0 : 84, q.meio ? 285 : 205, q.t ?? 88, q.tinta, q.contorno); if (painel === 1) costas(c, q);
}
export const FOLHA = { w: 1024, h: 848, k: 0.8 };
/** The four panels on one sheet: front and back on top, the sleeves below. */
export function folha(c: C2, q: Camisa | Local) { for (let i = 0; i < 4; i++) { c.save(); c.beginPath(); c.rect((i & 1) * 512, i > 1 ? 608 : 0, 512, i > 1 ? 240 : 608); c.clip(); c.setTransform(FOLHA.k, 0, 0, FOLHA.k, 256 + (i & 1) * 512, i > 1 ? 608 : 0); pano(c, q, i); c.restore(); } if ('desenha' in q) malha(c); }

/** A shirt laid flat, for the bag: front or back. */
export function vitrine(q: Camisa, px = 176, verso = false): HTMLCanvasElement {
  const v = document.createElement('canvas'); v.width = px; v.height = Math.round(px * 1.02); const c = v.getContext('2d')!, k = px / 720; c.setTransform(k, 0, 0, k, px / 2, 4 * k); const corpo = new Path2D('M-88 28C-130 48 -178 62 -214 84L-346 262L-262 330L-214 270V716C-80 726 80 726 214 716V270L262 330L346 262L214 84C178 62 130 48 88 28C60 ' + (verso ? '52 -60 52' : '116 -60 116') + ' -88 28Z'); c.save(); c.clip(corpo); c.fillStyle = q.base; c.fillRect(-360, 0, 720, 740); estampa(c, q, verso ? 1 : 0, 360, 740); if (q.p.t === 'faixa' || q.p.t === 'metade') { c.fillStyle = q.base; const m = new Path2D('M-214 60V276L-262 330L-360 262ZM214 60V276L262 330L360 262Z'); if (q.p.t === 'faixa') c.fill(m); }
  if (q.manga) { c.save(); c.clip(new Path2D('M-206 50V276L-262 334L-364 262L-214 60ZM206 50V276L262 334L364 262L214 60Z')); estampa(c, q, 2, 360, 740); c.restore(); }
  if (q.punho) { c.strokeStyle = q.punho; c.lineWidth = 40; c.beginPath(); c.moveTo(-350, 258); c.lineTo(-256, 334); c.moveTo(350, 258); c.lineTo(256, 334); c.stroke(); } c.strokeStyle = q.gola; c.lineWidth = 42; c.beginPath(); c.moveTo(-90, 26); c.bezierCurveTo(-60, verso ? 52 : 116, 60, verso ? 52 : 116, 90, 26); c.stroke(); if (verso) costas(c, q); else simbolo(c, q.s, q.meio ? 0 : 88, q.meio ? 300 : 205, (q.t ?? 88) * (q.meio ? 1.3 : 1.25), q.tinta, q.contorno);
  const g = c.createLinearGradient(-214, 0, 214, 0); g.addColorStop(0, 'rgba(0,0,0,.30)'); g.addColorStop(0.16, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.07)'); g.addColorStop(0.84, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.30)'); c.fillStyle = g; c.fillRect(-214, 0, 428, 740); c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 5; c.beginPath(); c.moveTo(-214, 270); c.quadraticCurveTo(-190, 170, -200, 88); c.moveTo(214, 270); c.quadraticCurveTo(190, 170, 200, 88); c.stroke(); c.restore(); return v;
}

// Layers 0 and 1 belong to Téo and Nando. Layer 2 holds Dico's shirt and trousers.
let tex: DataArrayTexture | null = null, tela: C2 | null = null; const LARG = 3, ja: string[] = [];
/** Paints a shirt on a layer. Without a screen (tests) nothing happens. */
export function pinta(camada: number, id: string) {
  if (typeof document === 'undefined' || ja[camada] === id) return;
  const q = camisa(id) ?? LOCAIS.find((l) => l.id === id);
  if (!q && !(camada === 2 && id === 'dico')) return;
  const { w, h } = FOLHA;
  if (!tex) { tex = new DataArrayTexture(new Uint8Array(w * h * 4 * LARG), w, h, LARG); tex.format = RGBAFormat; tex.type = UnsignedByteType; tex.colorSpace = NoColorSpace; tex.magFilter = LinearFilter; tex.minFilter = LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 8; U.uTC.value = tex; const v = document.createElement('canvas'); v.width = w; v.height = h; tela = v.getContext('2d', { willReadFrequently: true })!; }
  const faz = () => {
    if (ja[camada] !== id) return;
    if (q) folha(tela!, q); else { folhaDico(tela!); malha(tela!); }
    (tex!.image.data as Uint8Array).set(tela!.getImageData(0, 0, w, h).data, camada * w * h * 4);
    tex!.needsUpdate = true;
  };
  ja[camada] = id; faz();
  if (q) void document.fonts?.load('desenha' in q ? '40px Anton' : "700 40px 'Barlow Condensed'").then(faz);
}
