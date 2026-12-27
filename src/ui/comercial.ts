// The commercials of the Guanabelo supermarket: what the couple sees when the television is on. Drawn with the letters and colours of the shop, in Portuguese like everything on Brazilian television.
import { h } from './dom.ts';
import './comercial.css';

export type Anuncio = 'beleza' | 'aniversario';
const svg = (w: number, corpo: string) => `<svg viewBox="0 0 ${w} 100" aria-hidden="true">${corpo}</svg>`;
const ARTE = {
  xampu: svg(56, '<path d="M20 4h16v12H20z" fill="#fff"/><path d="M14 18h28a8 8 0 0 1 8 8v62a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8V26a8 8 0 0 1 8-8z" fill="#8a4fc0"/><path d="M12 42h32v30H12z" fill="#ffe100"/><path d="M18 50h20M18 57h20M18 64h12" stroke="#d8071f" stroke-width="3"/>'),
  esmalte: svg(48, '<path d="M17 4h14l3 44H14z" fill="#17181c"/><path d="M10 50h28a6 6 0 0 1 6 6v32a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8V56a6 6 0 0 1 6-6z" fill="#e0207a"/><path d="M11 58h7v28h-7z" fill="#fff" opacity=".55"/>'),
  batom: svg(44, '<path d="M14 40V20L30 8v32z" fill="#d8071f"/><path d="M11 40h22v16H11z" fill="#f0c24a"/><path d="M7 56h30v40H7z" fill="#17181c"/><path d="M12 60h5v32h-5z" fill="#fff" opacity=".3"/>'),
  perfume: svg(64, '<path d="M26 4h12v12H26z" fill="#f0c24a"/><path d="M22 18h20v8H22z" fill="#17181c"/><path d="M10 28h44a6 6 0 0 1 6 6v56a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6V34a6 6 0 0 1 6-6z" fill="#7fd4e8"/><path d="M4 58h56v32a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6z" fill="#2fa0c8"/><path d="M22 42h20v14H22z" fill="#fff"/>'),
  picanha: svg(100, '<path d="M8 62C10 34 40 16 66 22c24 5 32 26 24 44-8 17-34 22-54 20S7 80 8 62z" fill="#b3202a"/><path d="M8 62C10 34 40 16 66 22c12 3 20 9 24 17C70 28 32 36 20 74 11 71 7 68 8 62z" fill="#f6e3cf"/><path d="M40 60c10-10 24-12 36-8M44 72c10-6 20-8 32-6" stroke="#f0b0a0" stroke-width="3" fill="none"/>'),
  cerveja: svg(52, '<path d="M10 12h32l4 8v62l-4 10H10L6 82V20z" fill="#d9a21a"/><path d="M6 34h40v34H6z" fill="#fff"/><path d="M26 38l4 9 10 1-7 6 2 10-9-5-9 5 2-10-7-6 10-1z" fill="#d8071f"/><path d="M10 12h32v5H10z" fill="#e8e8e8"/>'),
  papel: svg(92, '<path d="M14 34a32 14 0 0 1 64 0v46a32 14 0 0 1-64 0z" fill="#f4f4f2"/><ellipse cx="46" cy="34" rx="32" ry="14" fill="#fff"/><ellipse cx="46" cy="34" rx="11" ry="5" fill="#b98d56"/><path d="M78 40v50l10-4V44z" fill="#e6e8ea"/>'),
  arroz: svg(70, '<path d="M10 10c10 6 40 6 50 0l4 76c-12 8-46 8-58 0z" fill="#fff"/><path d="M8 34h54l1 34H7z" fill="#d8071f"/><path d="M20 44h30M20 54h30" stroke="#ffe100" stroke-width="5"/>'),
};
const LOGO = `<svg viewBox="0 0 200 118" aria-label="Guanabelo"><path d="M14 6 196 34 122 112z" fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round"/><path d="M14 6 196 34 122 112z" fill="#ffc400"/><path d="M34 16 178 38 121 98z" fill="#ffe200"/><g font-family="'Archivo Black',sans-serif" text-anchor="middle"><text x="112" y="43" font-size="12.500" fill="#17181c" transform="rotate(8 112 43)">SUPERMERCADOS</text><text x="101" y="76" font-size="31" fill="#17181c" stroke="#fff" stroke-width="7" paint-order="stroke" textLength="190" lengthAdjust="spacingAndGlyphs">GUANABELO</text><text x="99" y="74" font-size="31" fill="#dc0a22" textLength="190" lengthAdjust="spacingAndGlyphs">GUANABELO</text></g></svg>`;
const VENDE: Record<Anuncio, { arte: keyof typeof ARTE; nome: string; preco: string }[]> = {
  beleza: [{ arte: 'xampu', nome: 'Xampu', preco: '4,99' }, { arte: 'esmalte', nome: 'Esmalte', preco: '1,00' }, { arte: 'batom', nome: 'Batom', preco: '3 por 1' }, { arte: 'perfume', nome: 'Perfume', preco: 'metade!' }],
  aniversario: [{ arte: 'picanha', nome: 'Picanha', preco: '49,90' }, { arte: 'cerveja', nome: 'Cerveja', preco: '2,79' }, { arte: 'papel', nome: 'Papel 12 rolos', preco: '9,99' }, { arte: 'arroz', nome: 'Arroz 5 kg', preco: '19,98' }],
};
const DIZ: Record<Anuncio, { em: string; g: string; b1: string; b2: string }> = { beleza: { em: 'Semana da', g: 'Beleza', b1: 'Cabelo liso, sim!', b2: 'Bolso liso, não!' }, aniversario: { em: 'É hoje!', g: 'ANIVERSÁRIO', b1: 'Chegue cedo!', b2: 'Chegue ontem!' } };
const LETRINHAS = 'Ofertas válidas enquanto durar o estoque ou a paciência, o que acabar primeiro. Limite de doze unidades por cliente, por sacola ou por cotovelada. Imagens meramente ilustrativas. A modelo não usa o produto. O produto não usa a modelo. Preço de dez por quinze não é erro, é criatividade. Reclamações na segunda-feira que vem depois da outra.';

/** Puts a commercial on the screen; what comes back takes it away. */
export function comercial(ui: HTMLElement, q: Anuncio, secs: number): () => void {
  const D = DIZ[q], el = h('div', 'comercial ' + q), tela = h('div', 'tela', h('i', 'raios')), marca = h('div', 'marca'), prods = h('div', 'prods'), bordao = h('p', 'bordao', h('i', '', D.b1), h('i', '', D.b2)); marca.innerHTML = LOGO; bordao.style.setProperty('--b', Math.max(4, secs - 3.7) + 's');
  VENDE[q].forEach((v, i) => { const f = h('figure'); f.style.setProperty('--i', String(i)); f.innerHTML = ARTE[v.arte]; f.append(h('figcaption', '', v.nome, h('b', '', v.preco))); prods.append(f); }); tela.append(marca, h('h2', '', h('span', '', D.em), h('em', '', D.g)), prods, bordao, h('div', 'canal', 'PLIM 12'), h('div', 'letrinhas', LETRINHAS), h('i', 'linhas')); el.append(tela);
  ui.insertBefore(el, ui.querySelector('.sub')); let foi = false; return () => { if (foi) return; foi = true; el.classList.add('fim'); setTimeout(() => el.remove(), 300); };
}
