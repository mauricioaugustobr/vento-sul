// The two great days of the Guanabelo supermarket. Out of nowhere the couple is on the sofa in front of the television, a commercial comes on, and they have to be there: the week of beauty, when the man with the microphone calls one flash offer after the other and not all of them are bargains, and the birthday of the house, when the shutter goes up and the whole city runs.
import { hypot, smooth } from '../core/math.ts';
import { fmt, money, tr, type Txt } from '../core/i18n.ts';
import { LAYER, mask, type Vec } from '../physics/world.ts';
import { B, type Rig } from '../actors/rig.ts';
import type { Person } from '../actors/person.ts';
import type { Def, Flow, Line, Run } from '../story/run.ts';
import { CAOS, COMERCIAL, FESTA, RELAMPAGO } from './locutor.ts';
import { reach as alcanca } from './convivas.ts';
import { cabe, caixa, type Banca } from './mercado.ts';
import { PREFABS } from '../world/layout.ts';

const { PI, sin, cos, abs, atan2 } = Math, resta = (m: Run) => (m.clock as { left: number } | null)?.left ?? 0;
type Dia = 'beleza' | 'aniversario';
/** Seconds each commercial needs at least. */
const DURA: Record<Dia, number> = { beleza: 11, aniversario: 9 };

// ---- in front of the television
const ANTES: Record<Dia, Line[]> = {
  beleza: [['nando', 'Trezentos canais e não tem nada passando.', 'Three hundred channels and nothing on.', 'Trescientos canales y no dan nada.'], ['teo', 'Deixa aí. Tá passando comercial.', 'Leave it there. The commercials are on.', 'Déjalo ahí. Están los comerciales.']],
  aniversario: [['nando', 'Cinco e quarenta da manhã. Por que a gente tá acordado?', 'Five forty in the morning. Why are we awake?', 'Cinco y cuarenta de la mañana. ¿Por qué estamos despiertos?'], ['teo', 'Porque você sentou no controle e a TV ligou no volume cinquenta.', 'Because you sat on the remote and the TV came on at volume fifty.', 'Porque te sentaste en el control y la tele se encendió a volumen cincuenta.']],
};
const DEPOIS: Record<Dia, Line[]> = {
  beleza: [['nando', 'Esmalte a um real?', 'Nail polish for one real?', '¿Esmalte a un real?'], ['teo', 'Você nem usa esmalte, Nando.', 'You don’t even wear nail polish, Nando.', 'Tú ni usas esmalte, Nando.'], ['nando', 'Por um real, eu uso.', 'For one real, I do.', 'Por un real, sí uso.'], ['teo', 'Pega a carteira. É aqui do lado.', 'Get your wallet. It’s right next door.', 'Agarra la cartera. Es aquí al lado.']],
  aniversario: [['teo', 'É hoje.', 'It’s today.', 'Es hoy.'], ['nando', 'Que horas abre?', 'What time do they open?', '¿A qué hora abren?'], ['teo', 'Às sete.', 'At seven.', 'A las siete.'], ['nando', 'Então a gente já tá atrasado.', 'Then we’re already late.', 'Entonces ya vamos tarde.']],
};
/** The couple on the sofa, the commercial, and off they go. */
const sala = (dia: Dia) => function* (m: Run): Flow {
  const g = m.g, M = g.mercado!, S = g.lay.spots.casa_sofa, L = COMERCIAL[dia]; if (M.direto || !S) { M.direto = false; m.bag.la = 1; return; }
  const F = [sin(S.r), cos(S.r)], R = [cos(S.r), -sin(S.r)], em = (f: number, l: number, h: number): Vec => ({ x: S.x + F[0] * f + R[0] * l, y: S.y + h, z: S.z + F[1] * f + R[1] * l }), corta = (de: Vec, para: Vec, dur: number, de2?: Vec, para2?: Vec, fov = 42) => g.cam.play({ from: de, to: para, from2: de2, to2: para2, fov, dur });
  const lado = g.player.me.id === 'nando' ? 1 : -1, rosto = (q: string) => { const k = (q === g.player.me.id ? -lado : lado) * M.assento, d = k > 0 ? 1 : -1; corta(em(1.25, k + d * 0.55, 1.12), em(0, k, 1.06), 5, em(1.12, k + d * 0.5, 1.1), undefined, 34); };
  g.hud?.fade(1, 0.5); yield 0.55; g.player.gun = 'punho'; if (dia === 'aniversario') g.env.setTime(5.67); M.senta(); g.hud?.toast(['Do nada, em casa…', 'Out of nowhere, at home…', 'De la nada, en casa…'], g.env.time < 6 ? ['Antes do sol nascer', 'Before sunrise', 'Antes de que salga el sol'] : '', 'lugar'); yield 0.5;
  yield* m.scene(function* () {
    corta(em(2.35, 1.05, 1.3), em(0, 0.05, 0.92), 9, em(1.9, 0.7, 1.22), em(0, 0, 0.98), 46); yield 1.6; for (const l of ANTES[dia]) { yield* m.say(l); } yield 0.3;
    corta(em(-1.05, 0.05, 1.42), em(3.9, 0, 0.92), 3, em(-0.7, 0.05, 1.36), undefined, 40); yield 0.9;
    { /* the television fills the picture */ const secs = Math.max(DURA[dia], (g.audio?.dub.secs('locutor', L[0]) ?? 0) + 1.6), fecha = g.hud?.anuncio(dia, secs), cala = g.audio?.toca('jingle', 0.34); yield 0.55; g.hud?.line(tr(['Televisão', 'Television', 'Televisión']), tr(L), '#ffe100', secs - 0.9); g.audio?.speak('locutor', L[0], null, secs - 1); yield secs - 0.55; fecha?.(); cala?.(); g.hud?.line(null); }
    corta(em(1.5, -0.15, 1.16), em(0, 0, 1), 5, em(1.32, -0.1, 1.13), undefined, 44); yield 0.9; for (const l of DEPOIS[dia]) { rosto(l[0]); yield* m.say(l); } yield 0.25; g.hud?.fade(1, 0.35); yield 0.4;
  });
  M.levanta(); g.hud?.fade(0, 0.6);
};
function* caminho(m: Run): Flow { if (m.bag.la) return; const s = m.g.lay.spots.merc_entrada; yield* m.reach({ x: s.x, y: s.y, z: s.z }, 3, ['Corra até o Guanabelo, do outro lado do estacionamento', 'Run to the Guanabelo, across the car park', 'Corre al Guanabelo, al otro lado del estacionamiento'], { foot: true }); }

// ---- to the till
function* paga(m: Run, fala: Line[]): Flow {
  const g = m.g, M = g.mercado!, [u, v] = caixa(3), [x, z] = M.mundo(u, v); yield* m.reach({ x, y: M.L.y, z }, 1.5, ['Carrinho cheio! Passe no caixa 4.', 'Trolley full! Go to till 4.', '¡Carrito lleno! Pasa por la caja 4.'], { foot: true }); m.clock = null; M.atendido = 3; const espera = M.atende();
  if (espera) yield espera + 0.15;
  yield* m.say(...fala);
}
const recorde = (m: Run, k: Dia, t: number) => { const s = m.g.dir?.save; if (!s) return; const o = s.races[k]; if (o === undefined || t < o) { s.races[k] = t; if (o !== undefined) m.g.hud?.toast(['Recorde pessoal', 'Personal best', 'Récord personal'], '', 'recorde'); } };
/** A shirt nobody can buy, for the bag. */
const brinde = (m: Run, k: Dia, nome: Txt) => { const f = m.g.dir?.save.flags; if (!f || f['brinde_' + k]) return; f['brinde_' + k] = 1; m.g.hud?.toast(fmt(['Brinde: {n}', 'Free gift: {n}', 'Regalo: {n}'], { n: tr(nome) }), ['Está na mochila, em Torcidas.', 'It is in your bag, under Fan shirts.', 'Está en la mochila, en Hinchadas.'], 'item'); };

// ---- the week of beauty: one flash offer after the other
/** The pink stands, for the offers that are not on a shelf: place and turn. */
const ESTANDES: [number, number][] = [[15.5, -8.3], [14.8, 11.6], [-14.2, 8], [15.5, 5.6], [13.7, -3.2], [-12.6, -9.1]], CESTA = 5, CHANCES = 3;
function* relampago(m: Run): Flow {
  const g = m.g, P = g.player, M = g.mercado!, L = M.L, em = (o: { u: number; v: number }): Vec => { const [x, z] = M.mundo(o.u, o.v); return { x, y: L.y, z }; };
  g.hud?.fade(1, 0.35); yield 0.4; P.gun = 'punho'; { const q = em({ u: -16.4, v: -8 }); m.put(q.x, q.z, PI + L.r, L.y); } M.forma(false); P.carrinho = 'carr_gb'; g.cam.snap(PI + L.r); for (const [u, v] of ESTANDES) { const q = em({ u, v }); m.solid('expo_b', q.x, L.y, q.z, L.r + PI); } g.hud?.fade(0, 0.5);
  m.goal(['Escute o locutor: cada oferta-relâmpago dura poucos segundos.', 'Listen to the announcer: every flash offer lasts only seconds.', 'Escucha al locutor: cada oferta relámpago dura pocos segundos.']); m.hint(['Cuidado com as pegadinhas. Nem todo grito é promoção.', 'Beware of the traps. Not every shout is a bargain.', 'Cuidado con las trampas. No todo grito es una oferta.'], 7); yield Math.max(3.4, M.diz(COMERCIAL.beleza)); g.audio?.ui('largada'); g.audio?.music('corrida');
  const sorteia = <T>(l: T[]) => l.map((o) => ({ o, k: g.rnd() })).sort((a, b) => a.k - b.k).map((q) => q.o), certas = sorteia(RELAMPAGO.filter((o) => !o.furada)), furadas = sorteia(RELAMPAGO.filter((o) => o.furada)), ordem = certas.flatMap((o, i) => (i === 1 || i === 3 || i === 4 ? [o, furadas.pop()!] : [o])), t0 = m.t; let n = 0, perdeu = 0, caiu = 0, esperto = 0, gasto = 0;
  for (const o of ordem) {
    if (n >= CESTA) break; const b: Banca = { nome: o.nome, u: o.u, v: o.v, resta: 99, g: 'g_xampu' }, q = em(o); M.diz(o.grito); M.corre(b); m.timer(o.furada ? 11 : 21, o.nome, null); const k = m.mark(q, 'item', 1.4, true); m.goal(fmt(['Oferta-relâmpago: {o}. Cesta da beleza: {n} de {N}', 'Flash offer: {o}. Beauty basket: {n} of {N}', 'Oferta relámpago: {o}. Cesta de belleza: {n} de {N}'], { o: tr(o.nome), n, N: CESTA })); let peguei = false;
    while (m.clock) { if (!P.auto && !P.me.down && hypot(P.x - q.x, P.z - q.z) < 1.55 && abs(P.y - q.y) < 1.5) { peguei = true; break; } yield 0; } const sobra = resta(m); m.unmark(k); m.clock = null;
    if (peguei) { gasto += o.preco; P.me.an.play('pega'); if (o.furada) { caiu++; g.audio?.ui('erro'); g.hud?.toast(['Caiu na pegadinha!', 'You fell for it!', '¡Caíste en la trampa!'], fmt(['{o} por {v}? Isso não é oferta.', '{o} for {v}? That is no bargain.', '¿{o} por {v}? Eso no es una oferta.'], { o: tr(o.nome), v: money(o.preco) }), 'mensagem'); } else { n++; if (n > 1) P.carrinho = 'carr_gc'; m.bag.folga = (m.bag.folga ?? 0) + sobra; g.audio?.ui('item'); g.hud?.toast(o.nome, fmt(['Na cesta: {n} de {N}', 'In the basket: {n} of {N}', 'En la cesta: {n} de {N}'], { n, N: CESTA }), 'item'); } }
    else if (o.furada) { esperto++; g.audio?.ui('item'); g.hud?.toast(['Boa! Essa era furada.', 'Well spotted! That was a trap.', '¡Bien! Esa era una trampa.'], ['Quem lê a etiqueta não paga mico.', 'Read the label and nobody laughs at you.', 'Quien lee la etiqueta no hace el ridículo.'], 'bonus'); }
    else { perdeu++; g.audio?.ui('erro'); g.hud?.toast(fmt(['Acabou: {a}', 'Sold out: {a}', 'Se acabó: {a}'], { a: tr(o.nome) }), fmt(['Chances: {n}', 'Chances left: {n}', 'Oportunidades: {n}'], { n: CHANCES - perdeu }), 'mensagem'); if (perdeu >= CHANCES) { m.fail(['A Semana da Beleza acabou sem você.', 'Beauty Week ended without you.', 'La Semana de la Belleza terminó sin ti.']); return; } }
    yield 1.1;
  }
  M.corre({ nome: '' as unknown as Txt, u: -5.7, v: 11.2, resta: 99 }); yield* paga(m, [['nando', 'A gente economizou noventa reais!', 'We saved ninety reais!', '¡Ahorramos noventa reales!'], ['teo', 'A gente veio comprar esmalte, Nando.', 'We came for nail polish, Nando.', 'Vinimos por esmalte, Nando.']]);
  const t = Math.round(m.t - t0), v = Math.max(40, Math.round(110 + 25 * esperto + 2 * (m.bag.folga ?? 0) - 30 * caiu - 10 * perdeu)); m.bag.bonus = v; recorde(m, 'beleza', t); g.audio?.music(null); g.hud?.toast(['Semana da Beleza: desafio cumprido!', 'Beauty Week: challenge complete!', 'Semana de la Belleza: ¡desafío cumplido!'], fmt(['Gastou {g} e economizou {v}', 'You spent {g} and saved {v}', 'Gastaste {g} y ahorraste {v}'], { g: money(gasto), v: money(v) }), 'bonus'); brinde(m, 'beleza', ['camisa Semana da Beleza', 'Beauty Week shirt', 'camiseta Semana de la Belleza']); yield 1.5; M.atendido = -1; P.carrinho = '';
}

// ---- the birthday
/** One pack, two people. Whoever pulls harder. */
function* disputa(m: Run, b: Banca): Flow {
  const g = m.g, P = g.player, M = g.mercado!, L = M.L, q = b.dono!, p = q.p, car = P.carrinho, me = P.me; let dx = P.x - p.p.x, dz = P.z - p.p.z; const l = hypot(dx, dz) || 1; dx /= l; dz /= l; P.control = false; P.aiming = false; P.carrinho = '';
  for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, PI]) { const c = cos(a), s = sin(a), ex = dx * c + dz * s, ez = dz * c - dx * s, x = p.p.x + ex * 1.18, z = p.p.z + ez * 1.18, [u, v] = M.local(x, z); if (!cabe(u, v) || !P.walker.fits(x, L.y + 0.03, z)) continue; dx = ex; dz = ez; P.warp(x, L.y + 0.03, z, atan2(-ex, -ez)); break; }
  q.yaw = p.yaw = atan2(dx, dz); { /* seen from the side, where there is more room */ const X = (P.x + p.p.x) / 2, Z = (P.z + p.p.z) / 2, y = L.y + 1.3, W = mask(0xffff, LAYER.world), livre = (k: number) => Math.min(3, ...[y, L.y + 0.7 /* not from behind a counter */].map((h) => (g.phys.ray(X, h, Z, dz * k, 0, -dx * k, 3.3, W)?.t ?? 3.3) - 0.3)), k = livre(1) >= livre(-1) ? 1 : -1, d = livre(k), em = (a: number, b: number, h: number): Vec => ({ x: X + dz * k * a + dx * b, y: L.y + h, z: Z - dx * k * a + dz * b }); g.cam.play({ from: em(d, 0.5, 1.62), to: em(0, 0, 1.12), from2: em(d * 0.9, -0.3, 1.5), fov: d < 2 ? 62 : 46, dur: 9 }); }
  p.an.hold = ''; p.item = ''; const n = b.g ?? 'g_arroz', h = m.thing(n, p.p.x, L.y + 1.1, p.p.z), forca = { historia: 0.17, normal: 0.25, dificil: 0.32 }[g.set.level] ?? 0.25; let f = 0.5, t = 0, puxao = 0;
  /* four hands on one pack, however tall the two are; who is winning leans back */ const W = PREFABS[n], pega = Math.max(W.d / 2, 0.1) + 0.07, aba = W.w / 2 + 0.03, pac: Vec = { x: (P.x + p.p.x) / 2, y: L.y + 1.27, z: (P.z + p.p.z) / 2 };
  const maos = (e: Person, quem: () => number) => (r: Rig) => { const c = sin(e.yaw), d = cos(e.yaw), X = pac.x - e.p.x, Z = pac.z - e.p.z, lado = X * d - Z * c, k = quem(); r.add(B.spine, 0.24 - 0.5 * k); r.add(B.chest, 0.08 - 0.16 * k); r.add(B.head, 0.24 * k - 0.1); for (const i of [0, 1]) { alcanca(r, i, aba + (i ? -lado : lado), pac.y - e.p.y, X * c + Z * d - pega, 0.08, true); r.grip(i, 0.32); } return false; }; me.an.conviva = maos(me, () => f + 0.12 * puxao); p.an.conviva = maos(p, () => 1 - f);
  m.bar(['Último pacote! Puxe!', 'Last pack! Pull!', '¡Último paquete! ¡Tira!'], () => f); g.hud?.prompt(PUXA); M.grita(q); g.audio?.at('empurrao', p.p.x, L.y + 1, p.p.z, 0.8, 1, 24);
  const passo = (dt: number) => { t += dt; puxao = Math.max(0, puxao - dt * 5); if (g.input.hits('interagir') || g.input.hits('atacar')) { f += 0.078; puxao = 1; g.cam.shake(0.05); } else if (g.input.held('interagir')) f += dt * 0.38; f -= dt * forca * (1 + 0.35 * sin(t * 4.1)); const k = 0.5 + (0.5 - f) * 0.3, a = me.p, c = p.p; pac.x = a.x + (c.x - a.x) * k; pac.y = L.y + 1.27 + 0.02 * sin(t * 11); pac.z = a.z + (c.z - a.z) * k; g.props.set(h, pac.x, pac.y - W.h / 2, pac.z, atan2(c.x - a.x, c.z - a.z) + 0.05 * sin(t * 9), 1); q.yaw = atan2(a.x - c.x, a.z - c.z); p.watch(me.headPos()); };
  let on = true; m.each((dt) => { if (on && f > 0 && f < 1) passo(dt); }); yield () => f <= 0 || f >= 1 || t > 14; on = false; m.bars.length = 0; g.hud?.prompt(null); m.drop(h); me.an.conviva = undefined; p.an.conviva = undefined; m.bag.puxou = f >= 0.5 ? 1 : 0; g.cam.play(null); g.cam.snap(me.yaw); M.solta1(b, f >= 0.5); if (f < 0.5) me.an.play('dano'); P.control = true; P.carrinho = car;
}
const PUXA: Txt = ['Puxar! Aperte sem parar', 'Pull! Keep pressing', '¡Tirar! Pulsa sin parar'];

/** The shutter, then six offers before they are gone, then the till. */
function* corrida(m: Run): Flow {
  const g = m.g, P = g.player, M = g.mercado!, N = 6, L = M.L, em = (b: { u: number; v: number }): Vec => { const [x, z] = M.mundo(b.u, b.v); return { x, y: L.y, z }; };
  g.hud?.fade(1, 0.35); yield 0.45; P.gun = 'punho'; g.env.setTime(6.9); const a = PI + L.r, p0 = em({ u: -19, v: -18.5 }); m.put(p0.x, p0.z, a, L.y); M.forma(); P.carrinho = 'carr_gb'; P.control = false; g.cam.snap(a);
  const ps = em({ u: -19, v: -16.45 }), folhas = Array.from({ length: 6 }, (_, i) => ({ h: m.thing('porta_gb', ps.x, L.y + 0.555 * i, ps.z, L.r), y: 0.555 * i, foi: false })); g.hud?.fade(0, 0.5);
  m.goal(['As portas vão abrir. Segure firme o carrinho.', 'The doors are about to open. Hold on to your trolley.', 'Las puertas van a abrir. Sujeta bien el carrito.']); m.hint(['Empurrão faz parte. Use o cotovelo quando a multidão fechar o caminho.', 'Shoving is part of it. Use your elbows when the crowd blocks the way.', 'Los empujones son parte del asunto. Usa el codo cuando la multitud cierre el paso.'], 8); M.diz(FESTA.fila); yield 3.4; for (const n of [3, 2, 1]) { g.hud?.banner(String(n), '', 'contagem'); g.audio?.ui('contagem'); yield 0.85; }
  // up it goes, and they run under it before it is open
  g.audio?.at('porta_aco', ps.x, L.y + 2.4, ps.z, 1, 1, 50); g.cam.shake(0.25); let k = 0, foi = false; m.each((dt) => { if (k >= 1) return; k = Math.min(1, k + dt / 2.1); const y = 3.5 * smooth(0, 1, k) * k; for (const q of folhas) if (!q.foi) { if (q.y + y > 3.1) { q.foi = true; m.drop(q.h); } else g.props.set(q.h, ps.x, L.y + q.y + y, ps.z, L.r, 1); } if (!foi && y > 1.3) { foi = true; M.larga(); } }); yield () => foi; M.diz(FESTA.abriu); yield 0.45; P.control = true; g.audio?.ui('largada'); g.audio?.music('corrida');
  const F = M.festa!, livres = [...F].sort(() => g.rnd() - 0.5), falta = livres.splice(0, N), levo: Banca[] = [], t0 = m.t; let n = 0, avisou = false, bronca = 0, brigas = 0, golpes = M.golpes, caiu: { b: Banca; at: () => Vec; k: ReturnType<Run['mark']>; t: number } | null = null, ultimo = m.t; m.timer(104, ['Ofertas até', 'Offers end in', 'Ofertas hasta'], ['As ofertas acabaram antes de você.', 'The offers ran out before you did.', 'Las ofertas se acabaron antes que tú.']);
  const K = new Map(falta.map((b) => [b, m.mark(em(b), 'item', 1.4, true)])), lista = () => m.goal(falta.length ? fmt(['Encha o carrinho: {l} ({n}/{N})', 'Fill the trolley: {l} ({n}/{N})', 'Llena el carrito: {l} ({n}/{N})'], { l: falta.map((b) => tr(b.nome)).join(', '), n, N }) : fmt(['Recupere o que caiu do carrinho ({n}/{N})', 'Get back what fell out of the trolley ({n}/{N})', 'Recupera lo que se cayó del carrito ({n}/{N})'], { n, N })), perto = (q: Vec, r: number) => !P.auto && !P.me.down && hypot(P.x - q.x, P.z - q.z) < r && abs(P.y - q.y) < 1.7, poe = (b: Banca) => { n++; levo.push(b); if (n > 1) P.carrinho = 'carr_gc'; g.audio?.ui('item'); P.me.an.play('pega'); g.hud?.toast(b.nome, fmt(['No carrinho: {n} de {N}', 'In the trolley: {n} of {N}', 'En el carrito: {n} de {N}'], { n, N }), 'item'); lista(); }, troca = (b: Banca) => { const o = livres.filter((e) => e.resta > 1).sort((e, f) => f.resta - e.resta)[0]; if (!o) { b.resta = 2; return; } livres.splice(livres.indexOf(o), 1); falta[falta.indexOf(b)] = o; m.unmark(K.get(b)); K.set(o, m.mark(em(o), 'item', 1.4, true)); g.hud?.toast(fmt(['Acabou: {a}', 'Sold out: {a}', 'Se acabó: {a}'], { a: tr(b.nome) }), fmt(['Leve no lugar: {b}', 'Take this instead: {b}', 'Lleva en su lugar: {b}'], { b: tr(o.nome) }), 'mensagem'); lista(); }; lista();
  while (n < N) {
    // twice somebody else has the last one
    if (brigas < 2 && m.t - t0 > (brigas ? 30 : 4) && falta.length > 1) { brigas++; const b = falta.filter((e) => !e.dono).sort((e, f) => { if (!e.g !== !f.g) return e.g ? -1 : 1; const A = em(e), B = em(f); return hypot(B.x - P.x, B.z - P.z) - hypot(A.x - P.x, A.z - P.z); })[0]; if (b) M.agarra(b); }
    for (const b of [...falta]) {
      if (perto(em(b), b.dono ? 2 : 1.55)) { const q = b.dono; if (q && !q.p.gone && !q.p.down && hypot(q.u - b.u, q.v - b.v) < 1.6) { yield* disputa(m, b); if (!m.bag.puxou) { g.audio?.ui('erro'); b.resta = 0; troca(b); continue; } } else if (q) M.solta1(b, false); falta.splice(falta.indexOf(b), 1); m.unmark(K.get(b)); if (b.resta > 1) b.resta--; poe(b); }
      else if (b.dono && (b.dono.p.gone || b.dono.p.dead)) b.dono = null; else if (b.resta <= 0) troca(b);
    }
    // a hard shove, and something falls out of the trolley
    if (M.golpes !== golpes) { golpes = M.golpes; if (!caiu && n > 0 && m.t - ultimo > 13 && g.rnd() < 0.6) { const b = levo.pop()!, w = g.rnd() * 6.3, q = g.debris.spawn(b.g ?? 'g_arroz', P.x + sin(w) * 0.5, P.y + 0.9, P.z + cos(w) * 0.5, { x: sin(w) * 2.2, y: 1.8, z: cos(w) * 2.2 }, w), at = () => (g.debris.pieces.includes(q) ? q.b.p : P.pos); n--; ultimo = m.t; caiu = { b, at, k: m.mark(at, 'item', 1.1, true), t: m.t }; g.audio?.ui('erro'); g.hud?.toast(fmt(['Caiu do carrinho: {a}', 'It fell out of the trolley: {a}', 'Se cayó del carrito: {a}'], { a: tr(b.nome) }), ['Pegue antes que alguém leve!', 'Grab it before somebody else does!', '¡Agárralo antes de que alguien se lo lleve!'], 'mensagem'); lista(); } }
    if (caiu) { const c = caiu, d = m.t - c.t; if ((d > 0.7 && perto(c.at(), 1.25)) || d > 11) { const i = g.debris.pieces.findIndex((q) => q.b.p === c.at()); if (i >= 0) g.debris.heal(i); m.unmark(c.k); caiu = null; ultimo = m.t; if (d > 11) { c.b.resta = 2; falta.push(c.b); K.set(c.b, m.mark(em(c.b), 'item', 1.4, true)); g.hud?.toast(fmt(['Levaram: {a}', 'Somebody took it: {a}', 'Se lo llevaron: {a}'], { a: tr(c.b.nome) }), ['Busque outro na prateleira.', 'Get another one from the shelf.', 'Busca otro en el estante.'], 'mensagem'); lista(); } else poe(c.b); } }
    if (bronca < CAOS.length && m.t - t0 > 13 + 17 * bronca && resta(m) > 34) M.diz(CAOS[bronca++]); if (!avisou && m.clock && resta(m) < 32) { avisou = true; M.diz(FESTA.corre); } yield 0;
  }
  const sobra = resta(m); yield* paga(m, [['teo', 'Seis ofertas, dois hematomas e um chinelo que não é meu.', 'Six offers, two bruises and a flip-flop that isn’t mine.', 'Seis ofertas, dos moretones y una chancla que no es mía.'], ['nando', 'Ano que vem a gente vem de capacete.', 'Next year we’re wearing helmets.', 'El año que viene venimos con casco.']]);
  const t = Math.round(m.t - t0); m.bag.bonus = 80 + Math.round(sobra * 4); recorde(m, 'aniversario', t); const anuncio = M.diz(FESTA.acabou); g.hud?.toast(fmt(['Compra fechada em {t} s', 'Shopping done in {t} s', 'Compra cerrada en {t} s'], { t }), fmt(['Você economizou {v}', 'You saved {v}', 'Ahorraste {v}'], { v: money(m.bag.bonus) }), 'bonus'); brinde(m, 'aniversario', ['camisa Sobrevivi ao Aniversário', '“I survived the Birthday Sale” shirt', 'camiseta Sobreviví al Aniversario']); g.audio?.music(null); yield Math.max(anuncio, 1.5); M.atendido = -1; P.carrinho = '';
}
export const ANIVERSARIO: Def = { id: 'aniversario', n: 0, title: ['Aniversário Guanabelo', 'Guanabelo Birthday Sale', 'Aniversario Guanabelo'], who: 'povo', at: 'merc_entrada', brief: ['As portas abrem e a cidade inteira corre. Encha o carrinho antes que as ofertas acabem.', 'The doors open and the whole city runs. Fill your trolley before the offers are gone.', 'Se abren las puertas y corre toda la ciudad. Llena el carrito antes de que se acaben las ofertas.'], reward: 0, need: [], stages: [sala('aniversario'), corrida], par: 70, side: true };
export const BELEZA: Def = { id: 'beleza', n: 0, title: ['Semana da Beleza Guanabelo', 'Guanabelo Beauty Week', 'Semana de la Belleza Guanabelo'], who: 'povo', at: 'merc_entrada', brief: ['O locutor grita, a oferta aparece e some em segundos. Leve cinco para casa e não caia nas pegadinhas.', 'The announcer shouts, the offer appears and is gone in seconds. Take five of them home and don’t fall for the traps.', 'El locutor grita, la oferta aparece y desaparece en segundos. Llévate cinco a casa y no caigas en las trampas.'], reward: 0, need: [], stages: [sala('beleza'), caminho, relampago], par: 130, side: true };
