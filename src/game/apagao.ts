// The lights go out in one part of town. Somebody has to ring ELEN, the power company, wait in the queue, get a protocol number, and wait again.
import type { Auto } from '../actors/auto.ts';
import { Driver } from '../actors/driver.ts';
import { Boarding, standAt, wayIn } from '../actors/embarque.ts';
import { Legs, between } from '../actors/legs.ts';
import { FIRM } from '../actors/looks.ts';
import type { Person } from '../actors/person.ts';
import { tr, type Txt } from '../core/i18n.ts';
import { clamp, sat, wrapPi } from '../core/math.ts';
import { LAYER, mask, type Vec } from '../physics/world.ts';
import { CAST } from '../story/cast.ts';
import type { Line } from '../story/run.ts';
import { zonaDe, type Zona } from '../world/map.ts';
import type { Ladder, Spot } from './escada.ts';
import type { Game } from './game.ts';

// ---- what people say
const CAIU: Line[][] = [
  [['povo', 'Ah, não! Na hora do jogo!', 'Oh, no! Right in the middle of the match!', '¡Ay, no! ¡En pleno partido!']],
  [['vizinha', 'Acabou a luz aí também?', 'Has the power gone at yours too?', '¿También se fue la luz ahí?'], ['vizinho', 'Acabou no bairro todo!', 'It’s gone in the whole neighbourhood!', '¡Se fue en todo el barrio!']],
  [['vizinho', 'Minha cerveja vai esquentar!', 'My beer is going to get warm!', '¡Se me va a calentar la cerveza!'], ['vizinha', 'E o meu bolo tá no forno elétrico!', 'And my cake is in the electric oven!', '¡Y mi pastel está en el horno eléctrico!']],
];
const CASAL: Line[][] = [
  [['nando', 'Acabou a luz. Liga pra ELEN, Téo.', 'The power’s gone. Call ELEN, Téo.', 'Se fue la luz. Llama a ELEN, Téo.'], ['teo', 'Liga você, que eu liguei da última vez.', 'You call, I did it last time.', 'Llama tú, que yo llamé la última vez.']],
  [['teo', 'Ué. Cadê a luz?', 'Hey. Where did the lights go?', 'Eh. ¿Y la luz?'], ['nando', 'Foi embora. Agora é ligar pra ELEN e envelhecer esperando.', 'Left. Now we call ELEN and grow old waiting.', 'Se fue. Ahora toca llamar a ELEN y envejecer esperando.']],
];
const BATEU: Line[] = [['teo', 'Era só um poste. Ninguém precisava desse poste, né?', 'It was only a pole. Nobody needed that pole, right?', 'Era solo un poste. Nadie necesitaba ese poste, ¿no?'], ['nando', 'Só o bairro inteiro.', 'Only the whole neighbourhood.', 'Solo el barrio entero.']];
const DEMORA: Line[][] = [
  [['teo', 'Já dá pra plantar um pé de manga e colher.', 'We could plant a mango tree and pick the fruit by now.', 'Ya daba tiempo de plantar un mango y cosechar.'], ['nando', 'E o protocolo ainda ia estar em análise.', 'And the protocol would still be under review.', 'Y el protocolo seguiría en análisis.']],
  [['nando', 'Será que eles vêm a pé?', 'Do you think they’re coming on foot?', '¿Vendrán a pie?'], ['teo', 'Vêm de Hum Mil. É mais devagar.', 'They’re coming in a Hum Mil. That’s slower.', 'Vienen en un Hum Mil. Es más lento.']],
];
const VOLTOU: Line[][] = [[['povo', 'Aêêê! Voltou!', 'Hooray! It’s back!', '¡Eeeh! ¡Volvió!'], ['vizinha', 'Aleluia! Liga a televisão!', 'Hallelujah! Turn the telly on!', '¡Aleluya! ¡Prende la tele!']], [['povo', 'Aêêê! Voltou!', 'Hooray! It’s back!', '¡Eeeh! ¡Volvió!'], ['vizinho', 'Ninguém respira perto do poste!', 'Nobody breathe near that pole!', '¡Que nadie respire cerca del poste!']]];

/** The recorded voice of the exchange. */
export const URA = {
  ola: ['ura', 'Você ligou para a ELEN. A luz vai, mas volta. Sua ligação é muito importante para nós.', 'You have reached ELEN. The light goes, but it comes back. Your call is very important to us.', 'Usted llamó a ELEN. La luz se va, pero vuelve. Su llamada es muy importante para nosotros.'] as Line,
  menu: ['ura', 'Para falta de luz, digite um. Para conta alta, digite dois. Para elogios, desligue.', 'For power cuts, press one. For high bills, press two. For compliments, hang up.', 'Por falta de luz, marque uno. Por factura alta, marque dos. Para elogios, cuelgue.'] as Line,
  conta: ['ura', 'Para baixar a conta, desligue tudo. Inclusive o telefone.', 'To lower your bill, switch everything off. Including the phone.', 'Para bajar la factura, apague todo. Incluido el teléfono.'] as Line,
  erro: ['ura', 'Opção inválida. Tente outra, que também não vai dar.', 'Invalid option. Try another one, it won’t work either.', 'Opción inválida. Pruebe otra, que tampoco va a funcionar.'] as Line,
  fila: [['ura', 'Todos os nossos atendentes estão ocupados. Ou no café.', 'All our agents are busy. Or having coffee.', 'Todos nuestros agentes están ocupados. O tomando café.'], ['ura', 'Não desligue. Se desligar, começa tudo de novo.', 'Don’t hang up. If you do, it all starts again.', 'No cuelgue. Si cuelga, empieza todo de nuevo.'], ['ura', 'Sua ligação continua sendo muito importante.', 'Your call is still very important.', 'Su llamada sigue siendo muy importante.']] as Line[],
};
type Heroi = 'teo' | 'nando';
const QUEIXA: Record<Heroi, Line[]> = {
  teo: [['teo', 'Moça, acabou a luz no bairro inteiro!', 'Miss, the power’s out in the whole neighbourhood!', '¡Señorita, se fue la luz en todo el barrio!'], ['teo', 'Desligar o bairro? Ele já tá desligado!', 'Switch the neighbourhood off? It is off!', '¿Apagar el barrio? ¡Si ya está apagado!'], ['teo', 'Úteis pra quem?', 'Working for whom?', '¿Hábiles para quién?']],
  nando: [['nando', 'Moça, caiu a luz no bairro todinho!', 'Miss, the lights are out in the whole area!', '¡Señorita, se cayó la luz en todito el barrio!'], ['nando', 'Moça, o bairro já veio desligado!', 'Miss, the neighbourhood came switched off!', '¡Señorita, el barrio ya vino apagado!'], ['nando', 'Horas úteis pra quem, moça?', 'Working hours for whom, miss?', '¿Horas hábiles para quién, señorita?']],
};
const JUREMA = {
  alo: ['jurema', 'ELEN, Jurema falando. Em que posso estar ajudando?', 'ELEN, Jurema speaking. How may I be helping you?', 'ELEN, habla Jurema. ¿En qué puedo estar ayudándole?'] as Line, desliga: ['jurema', 'Já tentou desligar e ligar o bairro de novo?', 'Have you tried switching the neighbourhood off and on again?', '¿Ya probó apagar y prender el barrio de nuevo?'] as Line,
  papel: ['jurema', 'Vou estar gerando o seu protocolo. Tem papel e caneta?', 'I will be generating your protocol number. Do you have pen and paper?', 'Voy a estar generando su protocolo. ¿Tiene papel y lápiz?'] as Line, prazo: ['jurema', 'O prazo é de quatro a setenta e duas horas. Úteis.', 'It takes four to seventy-two hours. Working hours.', 'El plazo es de cuatro a setenta y dos horas. Hábiles.'] as Line,
  fim: ['jurema', 'Posso estar ajudando em mais alguma coisa que eu também não vou resolver?', 'May I be helping you with anything else I also won’t be solving?', '¿Puedo estar ayudando en algo más que tampoco voy a resolver?'] as Line, tchau: ['jurema', 'A ELEN agradece. Avalie o atendimento com cinco estrelas.', 'ELEN thanks you. Please rate this call with five stars.', 'ELEN le agradece. Califique la atención con cinco estrellas.'] as Line,
  saiu: ['jurema', 'Consta aqui que a equipe já saiu. De onde, não consta.', 'It says here the crew has left. Where from, it doesn’t say.', 'Aquí consta que el equipo ya salió. De dónde, no consta.'] as Line, analise: ['jurema', 'O seu chamado está em análise. A análise está em análise.', 'Your request is under review. The review is under review.', 'Su solicitud está en análisis. El análisis está en análisis.'] as Line,
  normal: ['jurema', 'Aqui no sistema consta que a luz está normal. Se está escuro, é de noite.', 'The system says the power is fine. If it’s dark, it’s night.', 'En el sistema consta que la luz está normal. Si está oscuro, es de noche.'] as Line,
};
/** Digits as they are read out; six is “meia”, half a dozen, because on the phone it sounds less like three. */
export const DIGITOS: Line[] = [['jurema', 'Zero.', 'Zero.', 'Cero.'], ['jurema', 'Um.', 'One.', 'Uno.'], ['jurema', 'Dois.', 'Two.', 'Dos.'], ['jurema', 'Três.', 'Three.', 'Tres.'], ['jurema', 'Quatro.', 'Four.', 'Cuatro.'], ['jurema', 'Cinco.', 'Five.', 'Cinco.'], ['jurema', 'Meia.', 'Six.', 'Seis.'], ['jurema', 'Sete.', 'Seven.', 'Siete.'], ['jurema', 'Oito.', 'Eight.', 'Ocho.'], ['jurema', 'Nove.', 'Nine.', 'Nueve.']];
/** The conversation once somebody picks up. A number stands for the protocol being read out. */
export function conversa(h: Heroi, f: 'novo' | 'aberto' | 'normal', n = 0): (Line | 'protocolo')[] {
  const Q = QUEIXA[h]; return f === 'normal' ? [JUREMA.alo, Q[0], JUREMA.normal, JUREMA.tchau] : f === 'aberto' ? [JUREMA.alo, Q[0], n % 2 ? JUREMA.saiu : JUREMA.analise, JUREMA.papel, 'protocolo', JUREMA.tchau] : [JUREMA.alo, Q[0], JUREMA.desliga, Q[1], JUREMA.papel, 'protocolo', JUREMA.prazo, Q[2], JUREMA.fim, JUREMA.tchau];
}
/** Text messages about the state of things. */
const SMS: Txt[] = [
  ['Chamado {n} recebido. Situação: em análise.', 'Request {n} received. Status: under review.', 'Solicitud {n} recibida. Estado: en análisis.'], ['Chamado {n} atualizado. Situação: em análise.', 'Request {n} updated. Status: under review.', 'Solicitud {n} actualizada. Estado: en análisis.'],
  ['Chamado {n}: a equipe saiu da base e parou para o café.', 'Request {n}: the crew has left the depot and stopped for coffee.', 'Solicitud {n}: el equipo salió de la base y paró por un café.'], ['Chamado {n}: a equipe pegou trânsito. A culpa é do trânsito.', 'Request {n}: the crew is stuck in traffic. Blame the traffic.', 'Solicitud {n}: el equipo está en el tráfico. La culpa es del tráfico.'],
  ['Chamado {n}: a equipe está chegando à sua rua.', 'Request {n}: the crew is about to reach your street.', 'Solicitud {n}: el equipo está llegando a su calle.'], ['Chamado {n} encerrado. Dê cinco estrelas.', 'Request {n} closed. Please give five stars.', 'Solicitud {n} cerrada. Dé cinco estrellas.'],
];
const CAI: Txt = ['Acabou a luz: {z}', 'Power cut: {z}', 'Se fue la luz: {z}'], VEM: Txt = ['A luz voltou: {z}', 'Power is back: {z}', 'Volvió la luz: {z}'];
const CHEGOU: Line[] = [['valdir', 'Boa! Foi daqui que ligaram? Faz tempo?', 'Hello there! Was it here they called from? Long ago?', '¡Buenas! ¿Llamaron de aquí? ¿Hace mucho?']], RESPOSTA: Record<Heroi, Line> = { teo: ['teo', 'Faz. A gente quase casou esperando.', 'Ages. We nearly got married waiting.', 'Sí. Casi nos casamos esperando.'], nando: ['nando', 'Faz tanto tempo que eu já criei barba.', 'So long that I grew this beard.', 'Hace tanto que ya me creció la barba.'] };
const OLHANDO: Line[] = [['cleiton', 'Ih, rapaz. Quem foi que mexeu aqui?', 'Oh, dear. Who’s been fiddling with this?', 'Uy, compadre. ¿Quién metió mano aquí?'], ['valdir', 'Isso aí é pipa. É sempre pipa.', 'That’s a kite. It’s always a kite.', 'Eso es una cometa. Siempre es una cometa.']];
const SUBINDO: Line[] = [['cleiton', 'Segura a escada, Valdir! Larga esse celular!', 'Hold the ladder, Valdir! Put that phone away!', '¡Sujeta la escalera, Valdir! ¡Suelta ese celular!'], ['valdir', 'Tá segura. Confia.', 'It’s safe. Trust me.', 'Está segura. Confía.']];
const FIOS: Line[] = [['cleiton', 'É o fio azul ou o vermelho?', 'Is it the blue wire or the red one?', '¿Es el cable azul o el rojo?'], ['valdir', 'É o outro!', 'It’s the other one!', '¡Es el otro!']];
const PRONTO: Line[] = [['valdir', 'Prontinho! Se cair de novo, é só ligar. A gente vem. Um dia.', 'All done! If it goes again, just call. We’ll come. Some day.', '¡Listo! Si se va otra vez, solo llamen. Venimos. Algún día.']];
const SEM_UNO: Line[] = [['valdir', 'Ô! Traz o carro de volta! É da firma!', 'Oi! Bring the car back! It belongs to the company!', '¡Eh! ¡Devuelve el coche! ¡Es de la empresa!']], NA_MARRA: Line[] = [['cleiton', 'Sem escada? Então vai no chute mesmo.', 'No ladder? Then a good kick will have to do.', '¿Sin escalera? Entonces va a patadas.']];

const A: Vec = { x: 0, y: 0, z: 0 }, B: Vec = { x: 0, y: 0, z: 0 }, SOLID = mask(0xffff, LAYER.world);
export interface Trafo { x: number; y: number; z: number; r: number; /** radius of the pole */ raio: number }
type Passo = 'vem' | 'saem' | 'olham' | 'escada' | 'leva' | 'ergue' | 'sobe' | 'mexe' | 'desce' | 'dobra' | 'traz' | 'guarda' | 'entram' | 'vao' | 'chute' | 'fim';

/** Two men, a small car and a ladder. */
class Equipe {
  g: Game; A: Apagao; a: Auto; D: Driver; /** Cleiton climbs, Valdir supervises */ c: Person; v: Person; T: Trafo; st: Passo = 'vem'; t = 0; idade = 0; private L: Ladder | null = null; private S: Spot; private lc: Legs; private lv: Legs; private B: (Boarding | null)[] = [null, null]; private s = 0; private vs = 0; private faisca = 0; private dito = 0; private chutes = 0;
  constructor(ap: Apagao, T: Trafo, a: Auto, D: Driver, c: Person, v: Person) { this.A = ap; this.g = ap.g; this.T = T; this.a = a; this.D = D; this.c = c; this.v = v; this.lc = new Legs(ap.g, c); this.lv = new Legs(ap.g, v); this.S = this.lugar(); }
  /** Where the ladder goes: along the pavement, on the side that is free. */
  private lugar(): Spot { const g = this.g, T = this.T, q = g.net.nearestLane(T.x, T.z, undefined, 30), o = q ? g.net.laneAt(q.lane, q.s) : [0, 0, 0, Math.sin(T.r), Math.cos(T.r)]; const R = T.r + Math.PI / 2, tx = Math.sin(R), tz = Math.cos(R); /* the tank hangs on this side */ let best: [number, number] = [o[3], o[4]], bl = -1; for (const [x, z] of [[-o[3], -o[4]], [o[3], o[4]], [o[4], -o[3]], [-o[4], o[3]]] as [number, number][]) { const side = q ? (x * o[4] - z * o[3] > 0.5 && (T.x - o[0]) * o[4] - (T.z - o[2]) * o[3] < 0 ? 0.3 : 1) : 1, h = g.phys.ray(T.x + x * 0.3, T.y + 0.7, T.z + z * 0.3, x, 0, z, 2.7, SOLID), l = (h ? h.t : 2.7) * side * (x * tx + z * tz > 0.5 ? 0.15 : 1); if (l > bl + 0.05) { bl = l; best = [x, z]; } } return g.escadas.noPoste(T.x, T.z, T.y, T.raio, -best[0], -best[1], 4.7); }
  private get heroi(): Heroi { return this.g.player.me.id === 'nando' ? 'nando' : 'teo'; }
  private fala(l: Line[], perto = 26) { const g = this.g; if (between(this.v.p, g.player.pos) > perto || g.dir?.run) return; g.papo.say(l, { cleiton: this.c, valdir: this.v }); }
  private vai(s: Passo) { this.st = s; this.t = 0; }
  private anda(p: Person, L: Legs, x: number, z: number, v: number, dt: number, stop = 0.35) { const d = L.toward(x, z, v, dt, stop); L.step(dt); return d; }
  private para(p: Person, L: Legs, yaw: number, dt: number) { L.stop(); L.step(dt); p.face(yaw, dt, 5); }
  private rumo(p: Person) { return Math.atan2(this.T.x - p.p.x, this.T.z - p.p.z); }
  /** Out of the car, or back in; true when it is done. */
  private porta(i: 0 | 1, sair: boolean, dt: number): boolean {
    const g = this.g, a = this.a, p = i ? this.v : this.c, L = i ? this.lv : this.lc, k = this.B[i]; if (k) { k.tick(dt); if (!k.done) return false; this.B[i] = null; const e = k.end(); if (sair) { p.place(e.x, e.y + 0.02, e.z, e.yaw); p.an.body = 'pe'; p.an.ease(0.3); } else { a.board(p, i); p.an.ease(0.25); } return true; }
    if (sair) { if (p.auto !== a) return true; if (a.v.speedAbs > 0.5) return false; a.empty(p); if (wayIn(a, i)) this.B[i] = new Boarding(p, a, i, true, 1.05); else { a.door(i, A); p.place(A.x, g.phys.floor(A.x, A.z, A.y + 1.2), A.z, a.v.b.yaw()); p.an.body = 'pe'; } return false; }
    if (p.auto === a) return true; const q = standAt(a, i); a.at(q.x, 0, q.z, A); const m = a.v.model, b = a.v.b, w = m.W / 2 + 0.5, l = m.L / 2 + 0.5, dx = p.p.x - b.p.x, dz = p.p.z - b.p.z, lx = dx * b.l.x + dz * b.l.z, lz = dx * b.f.x + dz * b.f.z, sd = Math.sign(q.x); let x = A.x, z = A.z; if (lx * sd < w * 0.5 && Math.abs(lz) < l + 0.5) { const e = lz < 0 ? -1 : 1, r = Math.abs(lz) > l - 0.2, X = r ? sd * w : -sd * Math.max(w, Math.abs(lx)), Z = e * (l + 0.1); x = b.p.x + b.l.x * X + b.f.x * Z; z = b.p.z + b.l.z * X + b.f.z * Z; }
    const d = this.anda(p, L, x, z, 2.1, dt, 0.15); if (x === A.x && d < 0.3 && !a.who[i]) { L.stop(); if (wayIn(a, i)) this.B[i] = new Boarding(p, a, i, false, 1.05); else a.board(p, i); } else if (this.t > 14 && !a.who[i]) { a.board(p, i); return true; } return false;
  }
  private faiscas(n: number, k = 1) { const g = this.g, T = this.T, y = T.y + 5.2; g.fx.sparks(T.x, y, T.z, n, 4 * k); g.fx.light(T.x, y, T.z, 16 * k, 7, 8, 12); g.audio?.at('faisca', T.x, y, T.z, 0.9 * k, 0.9 + g.rnd() * 0.2, 70); }

  tick(dt: number) {
    const g = this.g, a = this.a, c = this.c, v = this.v, T = this.T, S = this.S, P = g.player; this.t += dt; this.idade += dt; if (c.gone || v.gone) { this.st = 'fim'; return; }
    // knocked about: they get up and carry on; a ladder that somebody took or tore down is a ladder they do not have
    for (const p of [c, v]) if (p.down) { if (this.B[p === c ? 0 : 1]) this.B[p === c ? 0 : 1] = null; if (p.rag && ((p.rag.still > 0.5 && p.downT > 1.5) || p.downT > 7)) p.rise(); else if (p.frozen && (p.downT += dt) > 3) p.rise(); if (p.dead) { this.larga(); this.A.volta(); this.st = 'fim'; } return; }
    const semCarro = a.gone || a.v.dead || a.driver === P.me; if (semCarro && this.dito < 9 && this.st !== 'vem') { this.dito = 9; if (a.driver === P.me) this.fala(SEM_UNO, 60); } if (semCarro && (this.st === 'vem' || this.st === 'saem')) { this.larga(); this.A.volta(); this.st = 'fim'; return; }
    const L = this.L; if (L && !g.escadas.all.includes(L)) { this.L = null; if (this.st !== 'vao' && this.st !== 'entram') { this.fala(NA_MARRA); this.solta(); this.vai('chute'); return; } } else if (L && (L.st === 'solta' || (this.st === 'sobe' || this.st === 'mexe' || this.st === 'desce') && L.st !== 'posta')) { L.dono = null; this.L = null; if (c.an.body === 'degrau') { this.solta(); c.fall(0, 0.5, 0, 2); } this.fala(NA_MARRA); this.vai('chute'); return; }
    switch (this.st) {
      case 'vem': if (this.D.arrived || (this.t > 70 && a.v.speedAbs < 0.5) || this.t > 110) { a.ind = 2; this.D.set('parar'); this.vai('saem'); } else if (this.t > 60 && Math.hypot(a.v.b.p.x - T.x, a.v.b.p.z - T.z) > 60 && g.unseen(a.v.b.p.x, a.v.b.p.y + 1, a.v.b.p.z, 4)) this.salto(); return;
      case 'saem': { const x = this.porta(0, true, dt), y = this.porta(1, true, dt); if (x && y) { this.vai('olham'); this.fala([...CHEGOU, RESPOSTA[this.heroi]]); } return; }
      case 'olham': { const o = (k: number, d: number): [number, number] => [T.x - S.dx * d + S.dz * k, T.z - S.dz * d - S.dx * k], [x, z] = o(0.55, 1.7), [X, Z] = o(-0.6, 2.1), d = between(c.p, { x, y: 0, z }) < 0.5 ? (this.para(c, this.lc, this.rumo(c), dt), 0) : this.anda(c, this.lc, x, z, 1.7, dt), e = between(v.p, { x: X, y: 0, z: Z }) < 0.5 ? (this.para(v, this.lv, this.rumo(v), dt), 0) : this.anda(v, this.lv, X, Z, 1.6, dt); if (d < 0.6 && e < 0.6) { A.x = T.x; A.y = T.y + 5; A.z = T.z; c.watch(A); v.watch(A); c.an.loop = 'cintura'; v.an.loop = 'bracos'; if (this.dito < 1) { this.dito = 1; this.t = 0; this.fala(OLHANDO); } else if (this.t > 6.5) { c.an.loop = v.an.loop = ''; c.watch(null); this.vai('escada'); } } else if (this.t > 20) this.vai('escada'); return; }
      case 'escada': { this.vigia(dt); if (!L) { if (!a.ladder) { this.fala(NA_MARRA); this.vai('chute'); return; } const s = Math.sign((c.p.x - a.v.b.p.x) * a.v.b.l.x + (c.p.z - a.v.b.p.z) * a.v.b.l.z) || -1; a.v.b.at(s * (a.v.model.W / 2 + 0.55), 0.2, -0.5, A); if (this.anda(c, this.lc, A.x, A.z, 1.9, dt) < 0.45 || this.t > 12) { this.lc.stop(); this.L = g.escadas.tira(a, c); this.t = 0; } return; } this.para(c, this.lc, L.rosto ?? c.yaw, dt); if (!L.moves.length) { L.rosto = null; this.vai('leva'); } return; }
      case 'leva': this.vigia(dt); if (this.anda(c, this.lc, S.sx, S.sz, 1.55, dt, 0.25) < 0.3 || this.t > 16) { this.lc.stop(); g.escadas.ergue(L!, S); this.vai('ergue'); } return;
      case 'ergue': this.vigia(dt); this.para(c, this.lc, L!.rosto ?? Math.atan2(S.dx, S.dz), dt); if (L!.st === 'posta') { c.an.hold = ''; this.s = 0.12; this.vs = 0; c.an.body = 'degrau'; c.an.ease(0.4); this.fala(SUBINDO); this.vai('sobe'); } return;
      case 'sobe': this.vigia(dt, true); this.degraus(1, dt); if (this.s >= S.s1 - 0.01) this.vai('mexe'); return;
      case 'mexe': this.vigia(dt, true); this.degraus(0, dt); if ((this.faisca -= dt) < 0) { this.faisca = 0.5 + g.rnd() * 1.1; this.faiscas(9, 0.6); } if (this.t > 2 && this.dito < 2) { this.dito = 2; this.fala(FIOS); } if (this.t > 7.5) { this.faiscas(34, 1.3); this.A.volta(); v.an.hold = ''; v.an.play('festeja'); this.vai('desce'); } return;
      case 'desce': this.vigia(dt); if (this.t > 1) this.degraus(-1, dt); else this.degraus(0, dt); if (this.s <= 0.13 && this.t > 1.5) { this.solta(); c.place(S.sx, S.sy, S.sz, c.yaw); this.fala(PRONTO); g.escadas.recolhe(L!); this.vai('dobra'); } return;
      case 'dobra': this.vigia(dt); this.para(c, this.lc, L!.rosto ?? c.yaw, dt); if (!L!.moves.length) this.vai('traz'); return;
      case 'traz': { this.vigia(dt); if (semCarro) { g.escadas.loosen(L!, 0, 0, 0, 0.5); L!.dono = null; this.L = null; this.vai('vao'); return; } const s = Math.sign((c.p.x - a.v.b.p.x) * a.v.b.l.x + (c.p.z - a.v.b.p.z) * a.v.b.l.z) || -1; a.v.b.at(s * (a.v.model.W / 2 + 0.6), 0.2, -0.4, A); if (this.anda(c, this.lc, A.x, A.z, 1.6, dt) < 0.45 || this.t > 14) { this.lc.stop(); g.escadas.guarda(L!, a); this.vai('guarda'); } return; }
      case 'guarda': this.vigia(dt); this.para(c, this.lc, L?.rosto ?? c.yaw, dt); if (!L || L.st === 'carro' || this.t > 5) { if (L) L.dono = null; this.L = null; c.an.hold = ''; this.vai('entram'); } return;
      case 'entram': if (semCarro) { this.vai('vao'); return; } { const x = this.porta(0, false, dt), y = this.porta(1, false, dt); if (x && y) { a.ind = 0; this.D.set('transito'); this.D.dest = null; this.D.route = []; a.brain = this.D; this.vai('vao'); } } return;
      case 'vao': { const q = c.auto ? a.v.b.p : c.p, d = Math.hypot(q.x - P.x, q.z - P.z); if (!c.auto) for (const [p, l] of [[c, this.lc], [v, this.lv]] as const) this.anda(p, l, p.p.x - S.dx * 20, p.p.z - S.dz * 20, 1.4, dt); if (d > 230 || (d > 70 && g.unseen(q.x, q.y + 1, q.z, 3))) this.st = 'fim'; return; }
      case 'chute': { this.vigia(dt); const d = Math.hypot(c.p.x - T.x, c.p.z - T.z); if (d > 0.95 && this.t < 9) { this.anda(c, this.lc, T.x - S.dx * 0.7, T.z - S.dz * 0.7, 1.9, dt, 0.2); return; } this.para(c, this.lc, this.rumo(c), dt); if ((this.faisca -= dt) < 0) { this.faisca = 1.3; this.chutes++; c.an.play('chute'); g.combat.after(0.3, () => { g.audio?.at('metal', T.x, T.y + 0.6, T.z, 0.9); this.faiscas(this.chutes > 2 ? 30 : 8, this.chutes > 2 ? 1.2 : 0.6); }); if (this.chutes > 2) { g.combat.after(0.35, () => this.A.volta()); this.vai(semCarro ? 'vao' : 'entram'); } } return; }
      case 'fim': return;
    }
  }
  /** What Valdir does meanwhile: looks up, or at his telephone. */
  private vigia(dt: number, celular = false) { const v = this.v, S = this.S; const x = this.T.x - S.dx * 2.3 - S.dz * 0.75, z = this.T.z - S.dz * 2.3 + S.dx * 0.75; if (between(v.p, { x, y: 0, z }) > 0.6) { v.an.hold = ''; this.anda(v, this.lv, x, z, 1.5, dt, 0.4); return; } this.para(v, this.lv, this.rumo(v), dt); if (celular && v.an.hold !== 'celular' && !v.an.act) { v.watch(null); v.an.hold = 'celular'; } else if (!celular && v.an.hold) v.an.hold = ''; }
  private degraus(to: number, dt: number) { const c = this.c, S = this.S, sn = Math.sin(S.a), cs = Math.cos(S.a); this.vs += (to * 0.85 - this.vs) * Math.min(1, dt * 8); const s0 = this.s; this.s = clamp(this.s + this.vs * dt, 0.1, S.s1); if (this.s === s0) this.vs *= 0.5; c.v.x = c.v.z = c.v.y = 0; c.p.x = S.x + S.dx * (cs * this.s - 0.13); c.p.y = S.y + sn * this.s; c.p.z = S.z + S.dz * (cs * this.s - 0.13); c.yaw = wrapPi(c.yaw + wrapPi(Math.atan2(S.dx, S.dz) - c.yaw) * Math.min(1, dt * 9)); c.an.body = 'degrau'; Object.assign(c.an.stair, { s: this.s, v: this.vs, sn, cs }); if (Math.floor(s0 / 0.3) !== Math.floor(this.s / 0.3)) this.g.audio?.at('degrau', c.p.x, c.p.y, c.p.z, 0.6, 0.95 + this.g.rnd() * 0.1, 40); }
  private solta() { const c = this.c; if (c.an.body === 'degrau') { c.an.body = 'pe'; c.an.ease(0.3); } c.an.hold = ''; this.v.an.hold = ''; this.c.an.loop = this.v.an.loop = ''; }
  private larga() { const L = this.L; this.solta(); if (L && this.g.escadas.all.includes(L) && L.st !== 'carro') { this.g.escadas.loosen(L, 0, 0, 0, 0.4); } if (L) L.dono = null; this.L = null; }
  /** Nobody is looking and they are still far away: they have been driving for a while already. */
  private salto() { const g = this.g, q = g.net.nearestLane(this.T.x, this.T.z, undefined, 40); if (!q) return; const s = Math.max(3, q.s - 26), o = g.net.laneAt(q.lane, s); if (!g.unseen(o[0], o[1] + 1, o[2], 4)) { this.t = 45; return; } this.a.v.place(o[0], o[1] + 0.12, o[2], Math.atan2(o[3], o[4])); this.D.lane = q.lane; this.D.s = s; this.destino(); this.t = 0; }
  destino() { const g = this.g, q = g.net.nearestLane(this.T.x, this.T.z, undefined, 40)!, l = g.net.lanes[q.lane], o = g.net.laneAt(q.lane, clamp(q.s - 2.5, 6, l.len - 2)); this.D.goTo(o[0], o[2]); this.D.pace = 0.8; this.D.side = -0.45; }
  /** Everything vanishes that belongs to them. */
  fim() { const g = this.g, a = this.a; this.larga(); this.B = [null, null]; for (const p of [this.c, this.v]) p.boarding = null; if (!a.gone && a !== g.player.auto) { g.traffic?.J.free(a.n); g.scrap(a); } else if (!a.gone) { a.keep = false; a.tag = ''; a.brain = null; } g.dismiss(this.c); g.dismiss(this.v); }
}

export type Etapa = 'chama' | 'ola' | 'menu' | 'fila' | 'atende' | 'fim';
/** How the queue moves. It does not always move forward. */
const FILA = { novo: [14, 13, 15, 9, 10, 4, 2, 1], curta: [7, 6, 8, 3, 1] };
/** One telephone call to ELEN. It goes on while the player walks about; the page in ui/elen.ts only shows it. */
export class Ligacao {
  A: Apagao; g: Game; st: Etapa = 'chama'; /** seconds in this stage, and of the whole call */ t = 0; dur = 0; /** place in the queue */ lugar = 0; /** what was said so far */ hist: { k: string; l: Txt | string }[] = []; /** protocol number and how many digits have been read out */ n = ''; lido = 0; motivo: 'novo' | 'aberto' | 'normal'; private q: (Line | 'protocolo')[] = []; private espera = 0; private k = 0; private F: number[] = FILA.novo; private toque = 0; private avisos = 0; private registrada = false;
  constructor(A: Apagao) { this.A = A; this.g = A.g; this.motivo = A.motivo; if (this.motivo !== 'novo') this.F = FILA.curta; }
  get falando() { return this.espera > 0 || this.q.length > 0; }
  /** Music while nobody talks. */
  get musica() { return this.st === 'fila' ? (this.espera > 0 ? 0.18 : 1) : 0; }
  get fim() { return this.st === 'fim'; }
  /** The page of the call is open and shows the words itself. */
  private get naTela() { return this.g.hud?.pages.top?.id === 'elen'; }
  private vai(s: Etapa, ...l: (Line | 'protocolo')[]) { this.st = s; this.t = 0; this.q.push(...l); }
  private diz(l: Line, secs = 0) { const g = this.g, me = g.player.me, p = l[0] === me.id ? me : null, s = tr([l[1], l[2], l[3]]), d = secs || Math.max(1.05 + s.length * 0.052, (g.audio?.dub.secs(l[0], l[1]) ?? 0) + 0.12); this.espera = d + (secs ? 0 : 0.16); p?.say(d - 0.15, l[1]); g.audio?.speak(l[0], l[1], p, d); return d; }
  /** A key on the dial. */
  tecla(c: string) { const g = this.g; g.audio?.tecla(c); if (this.st !== 'menu' || this.fim) return; this.q.length = 0; this.espera = 0; if (c === '1') this.entraNaFila(); else { this.vai('menu', c === '2' ? URA.conta : URA.erro, URA.menu); this.avisos++; } }
  private entraNaFila() { this.k = 0; this.lugar = this.F[0]; this.avisos = 0; this.vai('fila', URA.fila[0]); }
  desliga() { if (this.fim) return; const g = this.g; this.st = 'fim'; this.q.length = 0; this.espera = 0; g.audio?.hush(); g.hud?.line(null); g.audio?.ocupado(); if (this.motivo !== 'normal' && !this.registrada) g.hud?.toast(['Ligação perdida', 'Call lost', 'Llamada perdida'], ['Sem protocolo, sem conserto. Vai ter que ligar de novo.', 'No protocol, no repair. You will have to call again.', 'Sin protocolo no hay arreglo. Tendrás que llamar otra vez.'], 'raio'); }
  update(dt: number) {
    const g = this.g; if (this.fim) return; this.t += dt; this.dur += dt; if (g.dir?.run || g.player.me.down) { this.desliga(); return; }
    if (this.espera > 0) { this.espera -= dt; if (this.espera > 0) return; }
    if (this.lido > 0 && this.lido < this.n.length) { this.digito(); return; } const l = this.q.shift(); if (l === 'protocolo') { this.n = this.A.novo(); this.lido = 0; this.digito(); return; }
    if (l) { const S = CAST[l[0]], T: Txt = [l[1], l[2], l[3]]; this.hist.push({ k: l[0], l: T }); const d = this.diz(l); if (!this.naTela) g.hud?.line(S ? tr(S.name) : l[0], tr(T), S?.col ?? '#fff', d, l[0]); return; }
    if (this.n && !this.registrada) { this.registrada = true; this.A.registra(true, this.n); }
    if (this.st === 'chama') { if ((this.toque -= dt) <= 0) { this.toque = 2.4; if (this.t > 4) this.vai('ola', URA.ola, URA.menu); else g.audio?.chamando(); } }
    else if (this.st === 'ola') this.vai('menu'); else if (this.st === 'menu') { if (this.t > 14) { if (this.avisos++ > 1) this.entraNaFila(); else this.vai('menu', URA.menu); } }
    else if (this.st === 'fila') { if (this.t > 3.1) { this.t = 0; if (++this.k >= this.F.length) { this.vai('atende', ...conversa(g.player.me.id === 'nando' ? 'nando' : 'teo', this.motivo, this.A.chamadas)); return; } this.lugar = this.F[this.k]; if (this.k === 3 || this.k === 6) this.q.push(URA.fila[this.k === 3 ? 1 : 2]); } }
    else if (this.st === 'atende') { this.st = 'fim'; g.hud?.line(null); g.audio?.ocupado(); }
  }
  private digito() { const S = CAST.jurema, d = Number(this.n[this.lido++]), l = DIGITOS[d], s = this.n.slice(0, this.lido); if (this.lido === 1) this.hist.push({ k: 'jurema', l: '' }); this.hist[this.hist.length - 1].l = s; const t = this.diz(l, Math.max(0.42, (this.g.audio?.dub.secs('jurema', l[1]) ?? 0) + 0.02)); if (!this.naTela) this.g.hud?.line(tr(S.name), s, S.col, t + 0.3, 'jurema'); if (this.lido === this.n.length) this.espera += 0.7; }
}

export type Fase = 'normal' | 'escuro' | 'chamado' | 'equipe';
export class Apagao {
  g: Game; fase: Fase = 'normal'; zona: Zona | null = null; trafo: Trafo | null = null; /** seconds since the lights went out */ t = 0; /** seconds until the first cut */ espera: number; /** hour of the day of the next one */ private hora = -1; private dia = 0; private vezes = 0; /** seconds until the crew sets out, and how many messages have been sent */ falta = 0; private total = 1; private sms = 0; equipe: Equipe | null = null; /** protocols, the newest last */ protocolos: { n: string; sit: Txt }[] = []; private pisca: number[] = []; private on = false; private cochicho = 0; /** calls taken so far */ chamadas = 0; /** the call that is going on */ linha: Ligacao | null = null;
  constructor(g: Game) { this.g = g; this.espera = 380 + g.rnd() * 200; }
  private get calma() { const g = this.g; return !g.dir?.run && !g.dir?.quiet && !g.dir?.ending && !g.player.me.dead && !g.police?.level; }
  /** Is it dark here? */
  escuro(x: number, z: number): boolean { return this.on && this.g.view.semLuz(x, z); }
  /** Newest protocol number. */
  get protocolo(): string { return this.protocolos[this.protocolos.length - 1]?.n ?? ''; }
  private liga(on: boolean) { this.on = !on; this.g.view.corta(on ? null : this.zona); }

  update(dt: number) {
    const g = this.g, E = this.equipe; if (this.linha) { this.linha.update(dt); if (this.linha.fim) this.linha = null; } if (E) { E.tick(dt); if (E.st === 'fim') { E.fim(); this.equipe = null; if (this.fase === 'equipe') this.volta(); } }
    if (this.fase === 'normal') { this.piscadas(dt); this.batida(); if (!this.calma || E) return; if (this.vezes === 0) { if ((this.espera -= dt) < 0) { this.espera = 20; this.comeca(); } return; } if (g.env.day !== this.dia) { this.dia = g.env.day; this.hora = g.rnd() < 0.55 ? 5.5 + g.rnd() * 17.5 : -1; } if (this.hora >= 0 && g.env.time > this.hora) { this.hora = -1; this.comeca(); } return; }
    this.t += dt; this.piscadas(dt); if (g.dir?.run) { this.cala(); return; }
    if (this.t > 24 && (this.cochicho -= dt) < 0) { this.cochicho = 75 + g.rnd() * 60; const l = this.fase === 'chamado' && g.par && !g.par.away && between(g.par.p.p, g.player.pos) < 9 ? DEMORA[(g.rnd() * DEMORA.length) | 0] : null; if (l && !g.papo.talking && !g.papo.falou('demora' + l[0][1], 900)) g.papo.say(l); }
    if (this.fase === 'escuro') { /* nobody rings them: Dona Zefa does, in the end */ if (this.t > 900) this.registra(false); return; }
    if (this.fase === 'chamado') { this.falta -= dt; const k = 1 - this.falta / this.total, at = [0.02, 0.24, 0.46, 0.7, 0.97]; if (this.sms < at.length && k >= at[this.sms]) this.avisa(this.sms++); if (this.falta <= 0) this.manda(); }
  }
  /** A car against a pole with a transformer: that does it as well. */
  private vAntes = 0;
  private batida() { const g = this.g, a = g.player.auto, v = a ? a.v.speedAbs : 0, was = this.vAntes; this.vAntes = v; if (!a || was - v < 7 || was < 11 || !this.calma || this.equipe) return; const p = a.v.b.p; for (const t of g.lay.trafos) if (Math.hypot(t.x - p.x, t.z - p.z) < a.v.model.L / 2 + 0.9 && Math.abs(t.y - p.y) < 3) { const z = zonaDe(t.x, t.z); if (z && this.comeca(z, t)) { g.papo.hush(); g.combat.after(1.1, () => g.papo.say(BATEU)); } return; } }
  private piscadas(dt: number) { if (!this.pisca.length) return; this.pisca[0] -= dt; if (this.pisca[0] <= 0) { this.pisca.shift(); this.liga(this.pisca.length % 2 === (this.fase === 'normal' ? 0 : 1)); } }
  private avisa(i: number) { const p = this.protocolos[this.protocolos.length - 1]; if (!p) return; p.sit = SMS[i]; this.g.hud?.toast('ELEN', tr(SMS[i], { n: p.n.slice(-6) }), 'raio'); this.g.audio?.ui('mensagem'); }

  /** Lightning now and then picks the transformer of the street; not twice on one day, never in the middle of a mission. */
  paraRaio(): Trafo | null { const g = this.g, P = g.player; if (this.fase !== 'normal' || !this.calma || this.raioDia === g.env.day || g.rnd() > 0.05) return null; const L = g.lay.trafos.filter((t) => { const d = Math.hypot(t.x - P.x, t.z - P.z); return d > 38 && d < 170 && !!zonaDe(t.x, t.z); }); if (!L.length) return null; this.raioDia = g.env.day; return L[(g.rnd() * L.length) | 0]; }
  private raioDia = -1;
  /** Bang, and it is dark. */
  comeca(z: Zona | null = zonaDe(this.g.player.x, this.g.player.z), alvo: Trafo | null = null): boolean {
    const g = this.g, P = g.player; if (!z || this.fase !== 'normal') return false; const L = g.lay.trafos.filter((t) => Math.abs(t.x - z.x) < z.hx && Math.abs(t.z - z.z) < z.hz).sort((a, b) => Math.abs(Math.hypot(a.x - P.x, a.z - P.z) - 34) - Math.abs(Math.hypot(b.x - P.x, b.z - P.z) - 34)); if (!L.length) return false;
    if (alvo) L.unshift(alvo); this.zona = z; this.trafo = L[0]; this.fase = 'escuro'; this.t = 0; this.vezes++; this.dia = g.env.day; this.cochicho = 40; this.sms = 0; this.pisca = [0.16, 0.14, 0.1, 0.3, 0.12, 0.2]; this.liga(false); const T = L[0], d = Math.hypot(T.x - P.x, T.z - P.z);
    g.fx.sparks(T.x, T.y + 5.3, T.z, 46, 7); g.fx.light(T.x, T.y + 5.3, T.z, 40, 14, 13, 18); g.audio?.at('trafo', T.x, T.y + 5, T.z, 1, 1, 320); if (d < 70) g.cam.shake(0.25, { x: T.x, y: T.y, z: T.z }); g.combat.after(0.25, () => g.fx.sparks(T.x, T.y + 5.1, T.z, 26, 4)); g.predios.semLuz();
    const near = g.people.filter((p) => p.tag === 'civil' && !p.auto && !p.down && between(p.p, P.pos) < 24), C = CAIU[(this.vezes - 1) % CAIU.length], who: Record<string, Person | null> = {}; near.forEach((p, i) => { who[['povo', 'vizinha', 'vizinho'][i % 3]] ??= p; }); const l: Line[] = [...(near.length ? C : []), ...(g.par && !g.par.away && between(g.par.p.p, P.pos) < 10 ? CASAL[(this.vezes - 1) % CASAL.length] : [])]; if (l.length) g.combat.after(1.3, () => g.papo.say(l, { povo: null, vizinha: null, vizinho: null, ...who }));
    g.combat.after(3.4, () => { if (this.fase !== 'escuro') return; g.hud?.toast(tr(CAI, { z: z.nome }), ['Abra o celular e ligue para a ELEN.', 'Open your phone and call ELEN.', 'Abre el celular y llama a ELEN.'], 'raio'); }); return true;
  }
  /** Picks up the telephone. */
  disca(): Ligacao { if (!this.linha) { this.g.papo.hush(); this.linha = new Ligacao(this); } return this.linha; }
  /** The state the exchange finds when somebody rings. */
  get motivo(): 'novo' | 'aberto' | 'normal' { return this.fase === 'escuro' ? 'novo' : this.fase === 'normal' ? 'normal' : 'aberto'; }
  novo(): string { const g = this.g, d = () => String((g.rnd() * 10) | 0); return `2026${d()}${d()}${d()}${d()}${d()}${d()}${d()}`; }
  /** The call has been taken: from now on it is a matter of time. Ringing again gives another number, and hurries nobody. */
  registra(meu = true, n = this.novo()): string { this.chamadas++; this.protocolos.push({ n, sit: SMS[0] }); if (this.protocolos.length > 12) this.protocolos.shift(); if (this.fase === 'escuro') { this.fase = 'chamado'; this.total = this.falta = 125 + this.g.rnd() * 70; this.sms = 0; if (!meu) this.g.hud?.toast(['A Zefa ligou para a ELEN', 'Zefa called ELEN', 'Zefa llamó a ELEN'], ['Alguém tinha que ligar.', 'Somebody had to.', 'Alguien tenía que llamar.'], 'raio'); } return n; }
  /** Sends the car on its way: from a street out of sight, not the shortest one. */
  private manda(): boolean {
    const g = this.g, T = this.trafo!, n = g.net, tr_ = g.traffic; if (!tr_ || g.crowd.left < 4) { this.falta = 4; return false; } const to = n.nearestLane(T.x, T.z, undefined, 40); if (!to) { this.volta(); return false; } const P = g.player.pos, C: { lane: number; s: number }[] = [], o = [0, 0, 0, 0, 0]; tr_.pts.near(T.x, T.z, 230, (k) => { if (k.cls === 'terra' || k.cls === 'est') return; const d = Math.hypot(k.x - P.x, k.z - P.z); if (d < 55 || (d < 170 && !g.unseen(k.x, k.y + 1, k.z, 4))) return; C.push({ lane: k.lane, s: k.s }); });
    let best: { lane: number; s: number } | null = null, bl = 460; for (let i = 0; i < 28 && C.length; i++) { const k = C.splice((g.rnd() * C.length) | 0, 1)[0], r = n.route(k.lane, to.lane); if (!r.length) continue; let l = n.lanes[k.lane].len - k.s; for (const e of r) l += n.lanes[e].len; n.laneAt(k.lane, k.s, o); if (l < bl && l > 60 && !g.autos.some((q) => !q.gone && Math.hypot(q.v.b.p.x - o[0], q.v.b.p.z - o[2]) < 9)) { bl = l; best = k; } } if (!best) { this.falta = 3; if (this.t > 1500) this.volta(); return false; }
    this.fase = 'equipe'; this.envia(best.lane, best.s); return true;
  }
  /** Puts the crew on a lane at once. */
  envia(lane: number, s: number): Equipe {
    const g = this.g, o = g.net.laneAt(lane, s), yaw = Math.atan2(o[3], o[4]), a = g.auto('hum', o[0], o[1] + 0.12, o[2], yaw, { c1: FIRM[0], c2: FIRM[1], kit: 'escada', role: 'figura', tag: 'elen' }); a.keep = true; a.dirt = 0.7; const c = g.person('p_eletrica', o[0], o[1], o[2], yaw, { 10: 0x8a5a3b, 11: 0x1c1512 }, 'elen'), v = g.person('p_eletrica', o[0], o[1], o[2], yaw, { 10: 0xc6916b, 11: 0x8f8b86 }, 'elen'); a.board(c, 0); a.board(v, 1); c.an.ease(0); v.an.ease(0); this.fase = 'equipe';
    const D = new Driver(g, a, g.traffic!.J); D.lane = lane; D.s = s; a.brain = D; a.v.b.b.setLinvel({ x: o[3] * 6, y: 0, z: o[4] * 6 }, true); const E = (this.equipe = new Equipe(this, this.trafo!, a, D, c, v)); E.destino(); return E;
  }
  /** And there was light. */
  volta() {
    if (this.fase === 'normal') return; const g = this.g, z = this.zona!, P = g.player, p = this.protocolos[this.protocolos.length - 1]; this.fase = 'normal'; this.pisca = [0.1, 0.12, 0.14, 0.1]; this.liga(true); if (p) p.sit = SMS[5];
    const here = Math.abs(P.x - z.x) < z.hx + 60 && Math.abs(P.z - z.z) < z.hz + 60; if (!here) { g.hud?.toast(tr(VEM, { z: z.nome }), '', 'raio'); return; }
    g.audio?.at('aeee', P.x, P.y + 1.5, P.z, 0.9, 1, 60); const near = g.people.filter((q) => q.tag === 'civil' && !q.auto && !q.down && between(q.p, P.pos) < 40), who: Record<string, Person | null> = {}; near.forEach((q, i) => { g.combat.after(0.2 + g.rnd() * 0.7, () => { if (!q.gone && !q.down && !q.auto) q.an.play('festeja'); }); who[['povo', 'vizinha', 'vizinho'][i % 3]] ??= q; }); if (!g.papo.talking) g.papo.say(VOLTOU[(this.vezes - 1) % VOLTOU.length], { povo: null, vizinha: null, vizinho: null, ...who });
    g.combat.after(2.2, () => g.hud?.toast(tr(VEM, { z: z.nome }), p ? tr(SMS[5], { n: p.n.slice(-6) }) : '', 'raio'));
  }
  /** A mission begins: the city works, as if nothing had happened. */
  cala() { if (this.fase === 'normal' && !this.equipe) return; if (this.equipe) { this.equipe.fim(); this.equipe = null; } this.fase = 'normal'; this.pisca = []; this.liga(true); }
  /** Share of the light that is left inside buildings. */
  claridade(x: number, z: number): number { return this.escuro(x, z) ? 0.13 + 0.45 * sat(1 - this.g.env.night) : 1; }
}
