// Chapter 5, Santa Ladeira: a ship without a flag, and the name under its fresh paint.
import type { Txt } from '../../core/i18n.ts';
import type { Auto } from '../../actors/auto.ts';
import { Hunt, V, gunner, head, tips } from '../kit.ts';
import type { Def, Flow, Run } from '../run.ts';
import { amigo, conversa, encontro, junto, livre, pagina, perdeu, perto } from './comum.ts';

const VOLTE: Txt = ['Volte para a lancha', 'Get back in the speedboat', 'Vuelve a la lancha'];
const lancha = (m: Run, x: number, z: number, r: number): Auto => m.car('lancha', 'arraia', x, z, r, { y: 0.25, c1: 0xf2c028, c2: 0x1f6fa8, must: ['A lancha afundou.', 'The speedboat sank.', 'La lancha se hundió.'] });
/** Beside the pier of the fort. */
const PIER: [number, number] = [271, 779];

function* mestre(m: Run): Flow {
  const s = m.spot('marina'), at = perto(m, s, 0, 1.2); lancha(m, 322, 668, 0.4);
  yield* encontro(m, 'didi', at, ['Encontre o Mestre Didi na marina', 'Meet Master Didi at the marina', 'Encuentra al Maestro Didi en la marina'], [
    ['didi', 'O Kenji mandou dizer que vinha uma moça que olha pro céu e tropeça no cais.', 'Kenji sent word of a girl who looks at the sky and trips on the pier.', 'Kenji avisó que vendría una muchacha que mira al cielo y se tropieza en el muelle.'],
    ['teo', 'Eu só tropecei uma vez.', 'I only tripped once.', 'Solo me tropecé una vez.'],
    ['didi', 'Uma vez basta pra virar história, minha filha.', 'Once is enough to become a story, my dear.', 'Una vez basta para volverse historia, hija.'],
    ['teo', 'Mestre, toda terça chega um navio sem bandeira no nosso porto. O senhor conhece?', 'Master, every Tuesday a ship without a flag comes to our port. Do you know it?', 'Maestro, todos los martes llega un barco sin bandera a nuestro puerto. ¿Lo conoce?'],
    ['didi', 'Barco a gente conhece pelo gemido. Aquele geme feito quem deve.', 'You know a ship by the way it groans. That one groans like somebody who owes money.', 'A un barco se lo conoce por el gemido. Ese gime como quien debe dinero.'],
    ['didi', 'Na segunda ele dorme atrás do forte. Espera a neblina e vai embora pro sul, de luz apagada.', 'On Mondays it sleeps behind the fort. It waits for the fog and leaves for the south with its lights off.', 'Los lunes duerme detrás del fuerte. Espera la niebla y se va al sur con las luces apagadas.'],
    ['nando', 'E ninguém leu o nome dele?', 'And nobody has read its name?', '¿Y nadie leyó su nombre?'],
    ['didi', 'Passaram tinta por cima. Só que tinta nova em ferro velho não mente: com o sol de lado, a letra aparece.', 'They painted over it. But new paint on old iron can’t lie: with the sun from the side, the letters show.', 'Le pasaron pintura encima. Pero pintura nueva en hierro viejo no miente: con el sol de lado, la letra aparece.'],
    ['teo', 'Então a gente precisa de altura e de sol de lado.', 'Then we need height, and the sun from the side.', 'Entonces necesitamos altura y sol de lado.'],
    ['didi', 'O forte tem as duas coisas. Pega a lancha do meu sobrinho. E não arranha, que ele chora.', 'The fort has both. Take my nephew’s speedboat. And don’t scratch it, or he’ll cry.', 'El fuerte tiene las dos cosas. Toma la lancha de mi sobrino. Y no la rayes, que llora.'],
  ]);
}
function* travessia(m: Run): Flow {
  const b = lancha(m, 322, 668, 0.4); junto(m, 'didi', b); yield* m.ride(b, ['Entre na lancha amarela', 'Get in the yellow speedboat', 'Sube a la lancha amarilla']); m.hint(['Acelere com {frente} e vire antes: barco escorrega. {tras} freia e dá ré.', 'Speed up with {frente} and turn early: boats slide. {tras} brakes and reverses.', 'Acelera con {frente} y gira antes: el barco se desliza. {tras} frena y retrocede.'], 8);
  m.chat(['didi', 'Teu pai pousou nesta baía num avião de boia. Tão macio que a garça nem voou.', 'Your father landed on this bay in a floatplane. So softly that the heron didn’t even take off.', 'Tu padre amerizó en esta bahía con un hidroavión. Tan suave que la garza ni voló.'], ['teo', 'Ele fazia isso pra se exibir.', 'He did that to show off.', 'Lo hacía para presumir.'], ['didi', 'Fazia. E dava certo.', 'He did. And it worked.', 'Sí. Y le funcionaba.']);
  yield* m.reach(V(PIER[0], 0, PIER[1]), 17, ['Atravesse até o forte redondo', 'Cross to the round fort', 'Cruza hasta el fuerte redondo'], { car: b, slow: true, back: VOLTE });
}
function* muralha(m: Run): Flow {
  const g = m.g, n = m.spot('cargueiro'), b = lancha(m, PIER[0], PIER[1], 2.6); junto(m, 'didi', b); m.hint(['Saia da lancha com {veiculo} junto ao píer.', 'Leave the speedboat with {veiculo} at the pier.', 'Sal de la lancha con {veiculo} junto al muelle.'], 8);
  m.chat(['didi', 'Eu fico aqui, de motor quente. Entra pelo portão, sobe a escada da muralha e dá a volta pro lado do mar aberto.', 'I’ll stay here with the engine warm. Go in by the gate, climb the stairs up the wall and walk round to the open sea side.', 'Yo me quedo aquí, con el motor caliente. Entra por el portón, sube la escalera de la muralla y da la vuelta hacia el mar abierto.']);
  yield* m.photo(V(n.x, 11.6, n.z), 96, ['Fotografe a popa do navio do alto da muralha', 'Photograph the ship’s stern from the top of the wall', 'Fotografía la popa del barco desde lo alto de la muralla'], V(288, 11.6, 862));
  yield* m.scene(function* () {
    const s = Math.sin(n.r), c = Math.cos(n.r); m.cam(V(n.x - s * 17 + c * 6, 5.2, n.z - c * 17 - s * 6), V(n.x, 2.6, n.z), 6, V(n.x - s * 9 + c * 2.5, 3.6, n.z - c * 9 - s * 2.5), undefined, 38); yield 1.2;
    yield* m.say(['teo', 'Tem letra embaixo da tinta. O, C, T...', 'There are letters under the paint. O, C, T...', 'Hay letras debajo de la pintura. O, C, T...'], ['nando', 'Octávia. Octávio Valadares.', 'Octávia. Octávio Valadares.', 'Octávia. Octávio Valadares.']); m.close('teo', 1, 1.1); yield* m.say(['teo', 'Ele batizou o contrabando com o próprio nome.', 'He christened his smuggling ship with his own name.', 'Bautizó el contrabando con su propio nombre.'], ['didi', 'Minha filha, apagaram a luz do navio e acenderam a das lanchas. Desce!', 'My dear, they’ve put out the ship’s lights and lit the speedboats’. Come down!', 'Hija, apagaron la luz del barco y encendieron la de las lanchas. ¡Baja!']); void g;
  });
}
const VOLTA: [number, number][] = [[356, 742], [446, 716], [530, 692], [590, 654]];
function* fuga(m: Run): Flow {
  const g = m.g, b = lancha(m, PIER[0], PIER[1], 1.2); junto(m, 'didi', b); g.audio?.music('acao'); yield* m.ride(b, ['Corra de volta para a lancha', 'Run back to the speedboat', 'Corre de vuelta a la lancha']); perdeu(m, b);
  const H = new Hunt(m, { boat: [[330, 830], [300, 740], [410, 770], [480, 760], [250, 730]], id: ['arraia', 'espuma'], n: 2, total: 4, every: 9, gun: 'smg', aim: 1.4, delay: 4, c1: 0x1b2026, c2: 0xb23a2e }), p = m.who('nando'); if (p) gunner(m, p, H, 'pistola'); m.chat(['didi', 'Joga onda neles! Barco leve não gosta de onda atravessada!', 'Throw some waves at them! Light boats don’t like a wave from the side!', '¡Tírales olas! ¡A los barcos livianos no les gusta la ola atravesada!']);
  const T: Txt = ['Fuja até a enseada do farol', 'Escape to the lighthouse cove', 'Escapa hasta la ensenada del faro']; for (let i = 0; i < VOLTA.length; i++) { const [x, z] = VOLTA[i], fim = i === VOLTA.length - 1; yield* m.reach(V(x, 0, z), fim ? 20 : 34, T, { car: b, kind: 'corrida', beam: fim, back: VOLTE }); if (i === 2) { H.stop(); m.chat(['didi', 'Voltaram! Navio que se esconde não faz barulho na frente de farol.', 'They turned back! A ship in hiding makes no noise in front of a lighthouse.', '¡Se volvieron! Barco que se esconde no hace ruido delante de un faro.']); } } g.audio?.music(null);
}
function* enseada(m: Run): Flow {
  const [x, z] = livre(m, 638, 602, 4.5), y = m.g.phys.floor(x, z, 8), at = { x, y, z, r: head(x, z, 604, 640) }; amigo(m, 'didi', at); tips(m, [[0.4, ['Desça na praia com {veiculo}.', 'Get out on the beach with {veiculo}.', 'Baja en la playa con {veiculo}.'], 6]]); yield* m.reach(V(x, y, z), 3.4, ['Suba a praia até o Mestre Didi', 'Walk up the beach to Master Didi', 'Sube la playa hasta el Maestro Didi'], { foot: true, kind: 'pessoa' });
  yield* m.scene(function* () {
    const f = perto(m, at, 0, 1.75), [px, pz] = livre(m, f.x, f.z, y); m.put(px, pz, head(px, pz, x, z), y); yield 0.3;
    yield* conversa(m, 'didi', ['didi', 'Quarenta anos de saveiro e eu nunca corri tanto. Gostei.', 'Forty years under sail and I’d never gone that fast. I liked it.', 'Cuarenta años a vela y nunca corrí tanto. Me gustó.'], ['didi', 'Teu pai deixou isto no meu baú, enrolado em pano de vela. Era pra quem perguntasse do navio, e não do preço.', 'Your father left this in my trunk, wrapped in sailcloth. It was for whoever asked about the ship and not about the price.', 'Tu padre dejó esto en mi baúl, envuelto en tela de vela. Era para quien preguntara por el barco, y no por el precio.']);
    yield* pagina(m, 4, ['Dia 20, Santa Ladeira. O navio sem bandeira tem nome embaixo da tinta: Octávia. Homem que batiza barco com o próprio nome não resiste a assinar o resto. Carrega aqui na segunda e descarrega na terça, no píer três, com neblina. O Kenji sabe onde esperar.', 'Day 20, Santa Ladeira. The ship without a flag has a name under its paint: Octávia. A man who names a ship after himself can’t resist signing the rest. It loads here on Mondays and unloads on Tuesdays, at pier three, in the fog. Kenji knows where to wait.', 'Día 20, Santa Ladeira. El barco sin bandera tiene nombre debajo de la pintura: Octávia. Un hombre que bautiza un barco con su propio nombre no se resiste a firmar el resto. Carga aquí el lunes y descarga el martes, en el muelle tres, con niebla. Kenji sabe dónde esperar.']);
    yield* conversa(m, 'didi', ['teo', 'Terça. É amanhã.', 'Tuesday. That’s tomorrow.', 'Martes. Es mañana.'], ['didi', 'Então vai com Deus e com maré boa. E diz pro Kenji que ele ainda me deve uma rede.', 'Then go with God and a good tide. And tell Kenji he still owes me a net.', 'Entonces ve con Dios y con buena marea. Y dile a Kenji que todavía me debe una red.']);
  });
}
export const SANTA_LADEIRA: Def = { id: 'v5', n: 5, cidade: 'santaladeira', title: ['O Nome Embaixo da Tinta', 'The Name under the Paint', 'El Nombre Debajo de la Pintura'], who: 'kenji', at: 'marina', brief: ['O navio que descarrega no píer três não tem bandeira nem nome. Quem lê casco é o Mestre Didi, em Santa Ladeira.', 'The ship that unloads at pier three has no flag and no name. The one who can read a hull is Master Didi, in Santa Ladeira.', 'El barco que descarga en el muelle tres no tiene bandera ni nombre. Quien lee cascos es el Maestro Didi, en Santa Ladeira.'], reward: 2000, need: [], hour: 16.6, weather: 'limpo', par: 600, gift: ['Página 4 do diário', 'Page 4 of the logbook', 'Página 4 del diario'], stages: [mestre, travessia, muralha, fuga, enseada] };
