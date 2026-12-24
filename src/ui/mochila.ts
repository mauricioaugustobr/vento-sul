// The bag: Tab opens it, arrows, mouse, wheel or number keys choose, Enter takes it in hand, Tab or Esc closes without changing anything.
import { tr, type Txt } from '../core/i18n.ts';
import { sat } from '../core/math.ts';
import { CLASSES, COISAS, COLETES, GUNS, MUNI, atira, daClasse, picture, reserva, total, type Coisa, type Colete, type Gun, type Muni } from '../game/weapons.ts';
import type { Player } from '../actors/player.ts';
import { button, h, icon, rich } from './dom.ts';
import type { Hud } from './hud.ts';
import type { Page } from './pages.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
export type Aba = 'armas' | 'municao' | 'coletes' | 'coisas';
export const ABAS: { id: Aba; name: Txt; icon: string }[] = [{ id: 'armas', name: T('Armas', 'Weapons', 'Armas'), icon: 'pistola' }, { id: 'municao', name: T('Munição', 'Ammunition', 'Munición'), icon: 'balas' }, { id: 'coletes', name: T('Coletes', 'Vests', 'Chalecos'), icon: 'colete' }, { id: 'coisas', name: T('Coisas', 'Things', 'Cosas'), icon: 'item' }];
/** One thing in the bag: what it is, whether it can be taken, and where it lies in the grid. */
export interface Peca { aba: Aba; id: Gun | Muni | Colete | Coisa | 'nenhum'; col: number; lin: number; /** in hand, loaded or worn right now */ uso: boolean; /** can be chosen */ tem: boolean }

/** The choice in the bag, without anything that is drawn. */
export class Mochila {
  p: Player; aba: Aba = 'armas'; col = 0; lin = 0;
  constructor(p: Player) { this.p = p; this.abre('armas'); }
  pecas(aba = this.aba): Peca[] {
    const p = this.p, o: Peca[] = []; if (aba === 'armas') CLASSES.forEach((c, col) => daClasse(c.id).forEach((k, lin) => o.push({ aba, id: k, col, lin, uso: p.gun === k, tem: p.serve(k) })));
    else if (aba === 'municao') { const own = p.guns.get(p.gun)!, G = GUNS[p.gun]; G.munis.forEach((m, i) => o.push({ aba, id: m, col: i % 3, lin: (i / 3) | 0, uso: (own.tipo ?? 'comum') === m, tem: m === 'comum' || (own.extra?.[m] ?? 0) > 0 || own.tipo === m })); }
    else if (aba === 'coletes') { (Object.keys(COLETES) as Colete[]).forEach((c, i) => o.push({ aba, id: c, col: i, lin: 0, uso: p.colete === c, tem: p.coletes[c] !== undefined })); o.push({ aba, id: 'nenhum', col: 3, lin: 0, uso: !p.colete, tem: true }); }
    else (Object.keys(COISAS) as Coisa[]).forEach((c, i) => o.push({ aba, id: c, col: i % 4, lin: (i / 4) | 0, uso: c === 'lanterna' && p.luz, tem: c === 'celular' || (c === 'paraquedas' ? p.chute : (p.coisas[c] ?? 0) > 0) })); return o;
  }
  abre(a: Aba) { this.aba = a; const L = this.pecas(), q = L.find((x) => x.uso) ?? L.find((x) => x.tem) ?? L[0]; this.col = q?.col ?? 0; this.lin = q?.lin ?? 0; }
  get atual(): Peca | null { return this.pecas().find((q) => q.col === this.col && q.lin === this.lin) ?? null; }
  aponta(q: Peca) { this.col = q.col; this.lin = q.lin; }
  /** Moves the choice; empty places are skipped. */
  move(dx: number, dy: number) {
    const L = this.pecas(); if (!L.length) return; if (dy) { const C = L.filter((q) => q.col === this.col).sort((a, b) => a.lin - b.lin); if (!C.length) return; const i = C.findIndex((q) => q.lin === this.lin); this.aponta(C[(i + dy + C.length) % C.length]); return; }
    const cols = [...new Set(L.map((q) => q.col))].sort((a, b) => a - b), i = cols.indexOf(this.col), c = cols[(i + dx + cols.length) % cols.length], C = L.filter((q) => q.col === c), own = this.aba === 'armas' ? C.find((q) => q.uso) ?? C.find((q) => q.tem) : null; this.aponta(own && Math.abs(own.lin - this.lin) > 0 && !C.some((q) => q.lin === this.lin && q.tem) ? own : C.reduce((a, b) => (Math.abs(b.lin - this.lin) < Math.abs(a.lin - this.lin) ? b : a)));
  }
  /** A number key goes to the shelf, and on to the next weapon of that shelf. */
  prateleira(i: number) { if (this.aba !== 'armas') this.abre('armas'); const C = this.pecas().filter((q) => q.col === i), own = C.filter((q) => q.tem); if (!own.length) { this.col = i; this.lin = 0; return; } const j = this.col === i ? own.findIndex((q) => q.lin === this.lin) : -1; this.aponta(own[(j + 1) % own.length]); }
  passa(d: number) { const i = ABAS.findIndex((a) => a.id === this.aba); this.abre(ABAS[(i + d + ABAS.length) % ABAS.length].id); }
  /** Enter. Returns whether the bag closes, stays open, or whether it was not possible. */
  confirma(): 'fecha' | 'fica' | 'nao' {
    const q = this.atual, p = this.p; if (!q || !q.tem) return 'nao'; if (q.aba === 'armas') { p.pick(q.id as Gun); return 'fecha'; } if (q.aba === 'municao') { p.carrega(p.gun, q.id as Muni); return 'fecha'; } if (q.aba === 'coletes') { p.veste(q.id === 'nenhum' ? '' : (q.id as Colete)); return 'fica'; } if (q.id === 'celular') return 'fecha'; return p.usa(q.id as Coisa) ? 'fica' : 'nao';
  }
}

const bar = (name: Txt, k: number) => h('div', 'st', h('span', '', tr(name)), h('i', '', Object.assign(h('i'), { style: `transform:scaleX(${sat(k).toFixed(3)})` })));
/** How strong a weapon is, for the four bars: damage, pace, reach, steadiness. */
export const forca = (k: Gun): [number, number, number, number] => { const G = GUNS[k], d = G.dmg * Math.max(1, G.pellets) * (G.modo === 'golpe' || G.modo === 'soco' ? 1.7 : 1); return [Math.sqrt(d / 175), Math.min(1, 0.11 / G.rate + 0.12), Math.sqrt(G.range / 420), G.pellets || G.modo === 'sinal' ? 1 - Math.min(0.9, G.spread * 9 + G.kick * 4) : 0.6]; };

export function bagPage(H: Hud): Page {
  const g = H.g, P = g.player, B = new Mochila(P), I = g.input, tabs = h('div', 'abas'), grid = h('div', 'grade'), info = h('div', 'ficha'), dica = h('div', 'teclas'); let nega = 0;
  const quant = (q: Peca): string => { if (q.aba === 'armas') { const G = GUNS[q.id as Gun], o = P.guns.get(q.id as Gun); return !o ? '' : G.modo === 'joga' ? '×' + o.ammo : G.mag ? String(total(o)) : ''; } if (q.aba === 'municao') { const o = P.guns.get(P.gun)!, t = q.id as Muni; return String((t === 'comum' ? o.ammo : o.extra?.[t] ?? 0) + ((o.tipo ?? 'comum') === t ? o.mag : 0)); } if (q.aba === 'coletes') return q.id === 'nenhum' ? '' : q.tem ? `${Math.round(q.uso ? P.me.armor : P.coletes[q.id as Colete] ?? 0)}/${COLETES[q.id as Colete].max}` : ''; const n = q.id === 'paraquedas' ? (P.chute ? 1 : 0) : P.coisas[q.id as Coisa] ?? 0; return q.id === 'celular' || q.id === 'lanterna' || !n ? '' : '×' + n; };
  const nome = (q: Peca): Txt => q.aba === 'armas' ? GUNS[q.id as Gun].name : q.aba === 'municao' ? MUNI[q.id as Muni].name : q.aba === 'coletes' ? (q.id === 'nenhum' ? T('Sem colete', 'No vest', 'Sin chaleco') : COLETES[q.id as Colete].name) : COISAS[q.id as Coisa].name;
  const desc = (q: Peca): Txt => q.aba === 'armas' ? GUNS[q.id as Gun].desc : q.aba === 'municao' ? MUNI[q.id as Muni].desc : q.aba === 'coletes' ? (q.id === 'nenhum' ? T('Leve e solto.', 'Light and free.', 'Ligero y libre.') : COLETES[q.id as Colete].desc) : COISAS[q.id as Coisa].desc;
  const foto = (q: Peca): HTMLElement => { if (q.aba === 'armas') { if (q.id === 'punho') return icon('punho', 'gd'); const m = h('img', 'gd') as HTMLImageElement; m.src = picture(q.id as Gun); m.alt = ''; m.draggable = false; return m; } if (q.aba === 'municao') { const c = h('i', 'bala'); c.style.setProperty('--c', MUNI[q.id as Muni].cor); return c; } return icon(q.aba === 'coletes' ? (q.id === 'nenhum' ? 'roupas' : 'colete') : COISAS[q.id as Coisa].icon, 'gd'); };
  const verbo = (q: Peca): Txt => q.uso && q.id !== 'lanterna' ? T('Já está com você', 'Already on you', 'Ya lo llevas') : q.aba === 'armas' ? T('Empunhar', 'Take in hand', 'Empuñar') : q.aba === 'municao' ? T('Carregar', 'Load', 'Cargar') : q.aba === 'coletes' ? T('Vestir', 'Wear', 'Ponerse') : q.id === 'lanterna' ? (P.luz ? T('Apagar', 'Turn off', 'Apagar') : T('Acender', 'Turn on', 'Encender')) : q.id === 'celular' ? T('Abrir', 'Open', 'Abrir') : T('Usar', 'Use', 'Usar');
  const confirma = () => { const q = B.atual, r = B.confirma(); if (r === 'nao') { g.audio?.ui('erro'); nega = 0.35; el.classList.remove('nega'); void el.offsetWidth; el.classList.add('nega'); return; } if (r === 'fecha') { H.pages.shut('mochila'); if (q?.id === 'celular') H.open('celular'); return; } g.audio?.ui('clica'); H.weapon(); pinta(); };
  const cel = (q: Peca) => { const b = h('button', 'peca' + (q.tem ? '' : ' falta') + (q.uso ? ' uso' : ''), foto(q), quant(q) ? h('span', 'qt', quant(q)) : null) as HTMLButtonElement; b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-label', tr(nome(q))); b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) { B.aponta(q); marca(); } }); b.addEventListener('click', () => { const mesma = B.col === q.col && B.lin === q.lin; B.aponta(q); marca(); if (I.device !== 'toque' || mesma) confirma(); }); return b; };
  let cells: [Peca, HTMLElement][] = [];
  const marca = () => {
    const q = B.atual; for (const [p, b] of cells) b.classList.toggle('sel', p.col === B.col && p.lin === B.lin); cells.find(([p]) => p.col === B.col && p.lin === B.lin)?.[1].scrollIntoView({ block: 'nearest', inline: 'nearest' }); if (!q) { info.replaceChildren(h('div', 'fx', h('p', 'dim', tr(T('Punho não usa munição. Escolha antes uma arma de fogo.', 'Fists need no ammunition. Choose a firearm first.', 'Los puños no usan munición. Elige antes un arma de fuego.'))))); return; }
    const k = q.id as Gun, G = q.aba === 'armas' ? GUNS[k] : null, o = G ? P.guns.get(k) : null, f = G ? forca(k) : null; const falta = !q.tem ? (q.aba === 'armas' && P.guns.has(k) ? T('Acabou. Compre mais ou procure pela cidade.', 'All gone. Buy more or look around the city.', 'Se acabó. Compra más o busca por la ciudad.') : T('Você ainda não tem. Vende nas lojas da cidade.', 'You don’t have it yet. Sold in the city’s shops.', 'Aún no lo tienes. Se vende en las tiendas de la ciudad.')) : null;
    const partes: (HTMLElement | null)[] = [h('div', 'ft', foto(q)), h('div', 'fx', h('h3', '', tr(nome(q))), h('p', '', rich(I, desc(q))), falta ? h('p', 'falta', tr(falta)) : G && atira(k) && o ? h('p', 'cg', `${o.mag} / ${reserva(o)}`, o.tipo && o.tipo !== 'comum' ? h('span', '', tr(MUNI[o.tipo].name)) : null) : null), G && f ? h('div', 'fs', bar(T('Dano', 'Damage', 'Daño'), f[0]), bar(T('Rapidez', 'Speed', 'Rapidez'), f[1]), bar(T('Alcance', 'Range', 'Alcance'), f[2]), bar(T('Firmeza', 'Steadiness', 'Firmeza'), f[3])) : q.aba === 'coletes' && q.id !== 'nenhum' ? h('div', 'fs', bar(T('Proteção', 'Protection', 'Protección'), COLETES[q.id as Colete].max / 150), bar(T('Leveza', 'Lightness', 'Ligereza'), 1 - COLETES[q.id as Colete].peso * 6)) : null, h('div', 'fb', button(tr(verbo(q)), confirma, 'btn' + (q.uso && q.id !== 'lanterna' ? '' : ' main') + (q.tem ? '' : ' off')))]; info.replaceChildren(...partes.filter((x): x is HTMLElement => !!x));
    if (I.device === 'teclado') dica.replaceChildren(h('span', '', h('kbd', '', '←↑↓→'), tr(T('escolhe', 'choose', 'elige'))), h('span', '', h('kbd', '', 'Enter'), tr(T('confirma', 'confirm', 'confirma'))), h('span', '', h('kbd', '', 'Q'), h('kbd', '', 'E'), tr(T('troca de aba', 'change tab', 'cambia de pestaña'))), h('span', '', h('kbd', '', I.label('roda') || 'Tab'), tr(T('fecha', 'close', 'cierra')))); else if (I.device === 'gamepad') dica.replaceChildren(h('span', '', h('kbd', '', 'A'), tr(T('confirma', 'confirm', 'confirma'))), h('span', '', h('kbd', '', 'LB'), h('kbd', '', 'RB'), tr(T('troca de aba', 'change tab', 'cambia de pestaña'))), h('span', '', h('kbd', '', 'B'), tr(T('fecha', 'close', 'cierra')))); else dica.replaceChildren(h('span', '', tr(T('Toque para ver, toque de novo para pegar.', 'Tap to look, tap again to take it.', 'Toca para ver, toca otra vez para tomarlo.'))));
  };
  const pinta = () => {
    tabs.replaceChildren(...ABAS.map((a) => { const b = button(h('span', '', icon(a.icon), tr(a.name)), () => { B.abre(a.id); g.audio?.ui('passa'); pinta(); }, 'aba' + (a.id === B.aba ? ' on' : '')); b.tabIndex = -1; return b; })); const L = B.pecas(); cells = L.map((q) => [q, cel(q)]); grid.dataset.aba = B.aba; if (B.aba === 'armas') grid.replaceChildren(...CLASSES.map((c, i) => h('div', 'prat' + (L.some((q) => q.col === i && q.tem) ? '' : ' vazia'), h('header', '', h('kbd', '', i + 1), h('span', '', tr(c.name))), ...cells.filter(([q]) => q.col === i).map(([, b]) => b))));
    else grid.replaceChildren(...cells.map(([q, b]) => { b.append(h('span', 'nm', tr(nome(q)))); return b; }), ...(B.aba === 'municao' && L.length ? [h('p', 'para', tr(T('Para:', 'For:', 'Para:')), ' ', tr(GUNS[P.gun].name))] : [])); marca();
  };
  const el = h('div', 'page mochila', h('div', 'saco', h('div', 'xadrez'), h('header', '', h('h2', '', tr(T('Mochila', 'Bag', 'Mochila'))), tabs, button('×', () => H.pages.back(), 'cls')), grid, info, dica)); el.querySelector('.cls')!.setAttribute('aria-label', tr(T('Fechar', 'Close', 'Cerrar'))); (el.querySelector('.cls') as HTMLElement).tabIndex = -1;
  const anda = (dx: number, dy: number) => { B.move(dx, dy); g.audio?.ui('passa'); marca(); }; el.addEventListener('wheel', (e) => { e.preventDefault(); anda(0, e.deltaY > 0 ? 1 : -1); }, { passive: false }); pinta(); let rep = 0, dir = '';
  return {
    id: 'mochila', el, live: true, closed: () => { g.speed = 1; }, tick: (dt) => { g.speed = 0.08; if (nega > 0 && (nega -= dt) <= 0) el.classList.remove('nega'); const s = I.padStick?.(); if (!s || I.device !== 'gamepad') return; const d = Math.abs(s.x) > 0.6 ? (s.x > 0 ? 'd' : 'e') : Math.abs(s.y) > 0.6 ? (s.y > 0 ? 'b' : 'c') : ''; if (d !== dir) { dir = d; rep = 0; } if (d && (rep -= dt) <= 0) { rep = 0.17; anda(d === 'd' ? 1 : d === 'e' ? -1 : 0, d === 'b' ? 1 : d === 'c' ? -1 : 0); } },
    key: (c) => {
      const roda = I.keysOf('roda').includes(c), D: Record<string, [number, number]> = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }; if (roda || c === 'Escape' || c === 'Backspace') { H.pages.back(); return true; } if (D[c]) { anda(...D[c]); return true; } if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { confirma(); return true; } if (c === 'KeyQ' || c === 'KeyE') { B.passa(c === 'KeyE' ? 1 : -1); g.audio?.ui('passa'); pinta(); return true; } const n = /^(?:Digit|Numpad)([1-8])$/.exec(c); if (n) { const era = B.aba; B.prateleira(+n[1] - 1); g.audio?.ui('passa'); if (era === B.aba) marca(); else pinta(); return true; } return false;
    },
    pad: (b) => { if (b === 0) confirma(); else if (b === 4 || b === 5) { B.passa(b === 5 ? 1 : -1); g.audio?.ui('passa'); pinta(); } else if (b >= 12 && b <= 15) anda(b === 14 ? -1 : b === 15 ? 1 : 0, b === 12 ? -1 : b === 13 ? 1 : 0); else return false; return true; },
  };
}
