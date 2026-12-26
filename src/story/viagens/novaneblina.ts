// Chapter 7, Nova Neblina: the architect of the tower drew one floor less than was built.
import type { Txt } from '../../core/i18n.ts';
import { V, street, tips } from '../kit.ts';
import type { Def, Flow, Run } from '../run.ts';
import { amigo, ataca, fachada, fundo, caca, capangas, conversa, encontro, espera, junto, livre, pagina, perdeu, perto } from './comum.ts';

const CARRO: Txt = ['O carro ficou destruído.', 'The car was destroyed.', 'El coche quedó destruido.'], Q = 'otto';
const carro = (m: Run, x: number, z: number, tx: number, tz: number) => espera(m, 'carro', 'joaninha', x, z, [tx, tz], { c1: 0x58b3a6, c2: 0xf0ece0, must: CARRO });
const jipe = (m: Run, x: number, z: number, tx: number, tz: number) => espera(m, 'jipe', 'jangada', x, z, [tx, tz], { c1: 0x1b2026, c2: 0xb23a2e, must: CARRO });
/** Before the door of the hut on the edge. */
const cabana = (m: Run) => { const h = m.g.lay.inst.find((q) => q.n === 'colono_a' && Math.hypot(q.x - 772, q.z - 846) < 12), s = m.spot('fogo'); if (!h) return s; const [x, z] = m.g.lay.local(h, 0, 8); return { x, y: m.g.phys.floor(x, z, h.y + 1.6), z, r: h.r }; };

/** Under the sign of the coffee house. */
const cafe = (m: Run) => fachada(m, 'cafe_c', 370, 80, 2.6, 1.2);
function* chocolate(m: Run): Flow {
  const s = m.spot('cafe'), t = m.spot('telefBaixo'), at = cafe(m); carro(m, s.x, s.z, t.x, t.z);
  yield* encontro(m, Q, at, ['Encontre o arquiteto Otto na porta do Café Colonial', 'Meet Otto, the architect, at the door of the Colonial Café', 'Encuentra al arquitecto Otto en la puerta del Café Colonial'], [
    ['otto', 'Chocolate quente primeiro, assunto depois. É a regra da casa.', 'Hot chocolate first, business later. It’s the rule of the house.', 'Primero chocolate caliente, después el asunto. Es la regla de la casa.'],
    ['teo', 'O senhor desenhou a Torre Maré Nova.', 'You designed the Maré Nova Tower.', 'Usted diseñó la Torre Maré Nova.'],
    ['otto', 'Desenhei. E eles construíram um andar a mais.', 'I did. And they built one floor more.', 'La diseñé. Y ellos construyeron un piso de más.'],
    ['nando', 'Como assim, a mais?', 'What do you mean, more?', '¿Cómo que de más?'],
    ['otto', 'Fica embaixo do heliponto. Não tem botão no elevador, não tem placa e não está em planta nenhuma. Quer dizer: está na minha.', 'It’s right below the helipad. There’s no button in the lift, no sign, and it’s on nobody’s plans. That is to say: it’s on mine.', 'Está debajo del helipuerto. No tiene botón en el ascensor, no tiene letrero y no está en ningún plano. Es decir: está en el mío.'],
    ['teo', 'É lá que fica o transmissor.', 'That’s where the transmitter is.', 'Ahí está el transmisor.'],
    ['otto', 'O teu pai disse a mesma coisa, nessa mesma porta. Tomou três chocolates.', 'Your father said the same thing, at this very door. He had three hot chocolates.', 'Tu padre dijo lo mismo, en esta misma puerta. Se tomó tres chocolates.'],
    ['otto', 'E a firma também passou por aqui. Numa noite de julho tocou o alarme de deslizamento. Esvaziaram a encosta da cascata, todo mundo de pijama, naquele frio. Hoje ela tem portaria e piscina aquecida.', 'And the company came through here too. One July night the landslide alarm went off. They emptied the hillside by the falls, everybody in pyjamas, in that cold. Today it has a gatehouse and a heated pool.', 'Y la empresa también pasó por aquí. Una noche de julio sonó la alarma de derrumbe. Vaciaron la ladera de la cascada, todos en pijama, con ese frío. Hoy tiene portería y piscina climatizada.'],
    ['otto', 'A planta verdadeira está na minha cabana, lá no alto. Com esta neblina, só se sobe de teleférico.', 'The real plans are in my cabin, up at the top. In this fog the only way up is the chairlift.', 'El plano verdadero está en mi cabaña, allá arriba. Con esta niebla solo se sube en telesilla.'],
  ]);
}
function* serra(m: Run): Flow {
  const s = m.spot('cafe'), t = m.spot('telefBaixo'), k = carro(m, s.x, s.z, t.x, t.z), at = cafe(m); amigo(m, Q, at); yield* m.ride(k, ['Entre no carro do Otto', 'Get in Otto’s car', 'Sube al coche de Otto']); junto(m, Q, k); perdeu(m, k);
  m.chat(['otto', 'Vai devagar. Aqui a neblina tem nome e sobrenome. Quando ela desce, até o padre erra a porta da igreja.', 'Go slowly. Here the fog has a first name and a last name. When it comes down, even the priest misses the church door.', 'Ve despacio. Aquí la niebla tiene nombre y apellido. Cuando baja, hasta el cura se equivoca de puerta.'], ['teo', 'E como é que o senhor dirige assim?', 'And how do you drive like this?', '¿Y cómo maneja usted así?'], ['otto', 'Não dirijo. Por que você acha que o carro está novinho?', 'I don’t. Why do you think the car looks brand new?', 'No manejo. ¿Por qué crees que el coche está como nuevo?']);
  const e = street(m, t.x, t.z, [t.x + 30, t.z]); yield* m.reach(V(e.x, e.y, e.z), 14, ['Vá até a estação do teleférico, na cascata', 'Go to the chairlift station by the falls', 'Ve a la estación de la telesilla, en la cascada'], { car: k, slow: true });
}
/** Over the falls, side by side, with nothing but fog below. */
function* cadeirinha(m: Run): Flow {
  const g = m.g, C = g.cabo!, t = m.spot('telefBaixo'), k = carro(m, t.x, t.z, t.x + 30, t.z); junto(m, Q, k); m.hint(['Desça do carro com {veiculo}.', 'Get out of the car with {veiculo}.', 'Baja del coche con {veiculo}.'], 6);
  yield* m.press(V(t.x, t.y, t.z), 3.2, ['Suba de teleférico', 'Ride the chairlift up', 'Sube en la telesilla'], ['Embarcar', 'Board', 'Subir']); C.embarca(0); yield () => !!C.vou; C.pressa = 1.7; m.goal(['Suba até o mirante da cascata', 'Ride up to the lookout over the falls', 'Sube hasta el mirador de la cascada']); yield 3;
  m.chat(['otto', 'Eu fico aqui embaixo, de vigia. Meu joelho não gosta de altura.', 'I’ll stay down here and keep watch. My knee doesn’t like heights.', 'Yo me quedo aquí abajo, vigilando. A mi rodilla no le gusta la altura.'], ['nando', 'O meu também não.', 'Neither does mine.', 'A la mía tampoco.'], ['teo', 'Meu pai subiu aqui?', 'Did my father come up here?', '¿Mi padre subió aquí?'], ['otto', 'Subiu. Ficou olhando o vazio e falou: a minha filha ia gostar deste vento.', 'He did. He stood looking into the void and said: my daughter would like this wind.', 'Subió. Se quedó mirando el vacío y dijo: a mi hija le gustaría este viento.']);
  yield () => !C.vou;
}
function* visita(m: Run): Flow {
  const g = m.g, c = cabana(m), L = m.foes.filter((f) => !f.p.gone && !f.p.dead); if (!L.length) L.push(...capangas(m, c.x, c.z, c.y, 5, 'pistola', { raio: 7, de: c.r + 0.4, squad: 'cabana', parados: true, hp: 82 })); L[1].p.an.loop = 'conversa'; m.chat(['nando', 'Tem luz na cabana. E o Otto está lá embaixo.', 'There’s a light in the cabin. And Otto’s down there.', 'Hay luz en la cabaña. Y Otto está allá abajo.']);
  let visto = false; m.squad('cabana').onAlarm = () => { if (visto) return; visto = true; g.audio?.music('acao'); m.chat(['capanga', 'Quem é que sobe aqui com um tempo desses? Fogo!', 'Who comes up here in weather like this? Fire!', '¿Quién sube aquí con este tiempo? ¡Fuego!']); for (const f of L) { f.mind = 'posto'; } ataca(m, L.filter((f) => !f.p.dead)); }; for (const f of L) f.view = 11;
  tips(m, [[0.6, ['Na neblina ninguém enxerga longe. Chegue agachando com {abaixar} e use o que tem para se proteger.', 'Nobody sees far in the fog. Sneak up with {abaixar} and use what there is for cover.', 'En la niebla nadie ve lejos. Acércate agachándote con {abaixar} y cúbrete con lo que haya.'], 10]]); yield* m.beat(L, ['Tire os homens da Escudo da cabana', 'Drive the Escudo men away from the cabin', 'Saca a los hombres de Escudo de la cabaña']); g.audio?.music(null);
}
function* planta(m: Run): Flow {
  const g = m.g, c = cabana(m), [x, z] = livre(m, ...((): [number, number] => { const p = perto(m, c, 1.6, -1.2); return [p.x, p.z]; })(), c.y), y = g.phys.floor(x, z, c.y + 1.5); m.once('tubo', () => { m.bag.tubo = m.thing('caixa', x, y + 0.01, z, c.r + 0.3, 0x3b5a4a, 0xb98a2c, 0.42); });
  yield* m.press(V(x, y, z), 2.2, ['Pegue a caixa das plantas, na porta da cabana', 'Take the box of plans by the cabin door', 'Toma la caja de los planos, en la puerta de la cabaña'], ['Ver as plantas', 'See the plans', 'Ver los planos']); g.player.me.an.play('pega');
  yield* m.scene(function* () {
    yield 0.8; m.drop(m.bag.tubo); const [px, pz] = livre(m, x, z, y); m.put(px, pz, c.r, y); m.close('teo', 1, 1.1); yield* m.say(['teo', 'Casa de máquinas, escada de serviço, heliponto. E aqui, uma sala sem nome.', 'Machine room, service stairs, helipad. And here, a room with no name.', 'Sala de máquinas, escalera de servicio, helipuerto. Y aquí, una sala sin nombre.']);
    yield* pagina(m, 6, ['Dia 33, Nova Neblina. A torre tem um andar que não existe. O que não existe não paga luz, não tem porteiro e não entra em processo nenhum. É lá que a mentira mora. Por baixo ninguém passa. Alguém vai ter que chegar por cima.', 'Day 33, Nova Neblina. The tower has a floor that doesn’t exist. What doesn’t exist pays no electricity, has no doorman and appears in no file. That is where the lie lives. Nobody gets through from below. Somebody will have to come from above.', 'Día 33, Nova Neblina. La torre tiene un piso que no existe. Lo que no existe no paga luz, no tiene portero y no figura en ningún expediente. Ahí vive la mentira. Por abajo nadie pasa. Alguien va a tener que llegar por arriba.']);
    m.close('teo', -1, 1.1); yield* m.say(['otto', 'Vocês acharam? Então desçam logo. Estão subindo mais dois jipes pela estrada!', 'Did you find it? Then hurry down. Two more jeeps are coming up the road!', '¿La encontraron? Entonces bajen ya. ¡Vienen subiendo dos jeeps más por la carretera!']); m.close('nando', 1, 1.1); yield* m.say(['nando', 'O jipe deles está com a chave no contato. Eu sempre disse que eles eram descuidados.', 'Their jeep has the key in the ignition. I always said they were careless.', 'Su jeep tiene la llave puesta. Siempre dije que eran descuidados.']);
  });
}
function* ladeira(m: Run): Flow {
  const a = m.spot('telefAlto'), b = m.spot('cafe'), k = jipe(m, a.x, a.z, b.x, b.z); m.g.audio?.music('acao'); yield* m.ride(k, ['Entre no jipe da Escudo', 'Get in the Escudo jeep', 'Sube al jeep de Escudo']); perdeu(m, k); caca(m, { n: 2, total: 5, every: 10, delay: 5 }, 'nando');
  const e = street(m, b.x, b.z, [b.x + 30, b.z]); yield* m.reach(V(e.x, e.y, e.z), 14, ['Desça a serra até o Café Colonial', 'Drive down the mountain to the Colonial Café', 'Baja la sierra hasta el Café Colonial'], { car: k, slow: true }); m.g.audio?.music(null);
}
function* maisUm(m: Run): Flow {
  const at = cafe(m); amigo(m, Q, at); fundo(at.fundo); yield* m.reach(V(at.x, at.y, at.z), 3.2, ['Mostre a planta para o Otto', 'Show the plans to Otto', 'Muéstrale el plano a Otto'], { foot: true, kind: 'pessoa' });
  yield* m.scene(function* () {
    const f = perto(m, at, 0, 1.75), [x, z] = livre(m, f.x, f.z, at.y); m.put(x, z, at.r + Math.PI, at.y); yield 0.3;
    yield* conversa(m, Q, ['otto', 'A porta de verdade é pela casa de máquinas. De helicóptero, vocês chegam antes do elevador.', 'The real way in is through the machine room. By helicopter, you’ll get there before the lift does.', 'La puerta de verdad es por la sala de máquinas. En helicóptero llegan antes que el ascensor.'], ['teo', 'A Iara está procurando um.', 'Iara is looking for one.', 'Iara está buscando uno.'], ['otto', 'Dois anos eu dormi mal por causa daquele andar. Derruba a mentira, guria. O prédio pode ficar.', 'For two years I slept badly because of that floor. Bring down the lie, girl. The building can stay.', 'Dos años dormí mal por culpa de ese piso. Derriba la mentira, muchacha. El edificio puede quedarse.'], ['nando', 'Agora eu aceito aquele chocolate.', 'I’ll have that hot chocolate now.', 'Ahora sí acepto ese chocolate.']); fundo(); m.g.player.me.hp = m.g.player.me.max;
  });
}
export const NOVA_NEBLINA: Def = { id: 'v7', n: 7, cidade: 'novaneblina', title: ['O Andar que Não Existe', 'The Floor that Doesn’t Exist', 'El Piso que No Existe'], who: 'iara', at: 'cafe', brief: ['Os sinais se cruzam no alto da Torre Maré Nova, mas a planta da prefeitura não mostra nada lá. Quem desenhou a torre mora em Nova Neblina: Otto.', 'The signals cross at the top of the Maré Nova Tower, but the city’s plans show nothing there. The man who designed it lives in Nova Neblina: Otto.', 'Las señales se cruzan en lo alto de la Torre Maré Nova, pero el plano del municipio no muestra nada allí. Quien la diseñó vive en Nova Neblina: Otto.'], reward: 2600, need: [], hour: 16.4, weather: 'neblina', par: 760, gift: ['Página 6 do diário e a planta da torre', 'Page 6 of the logbook and the plans of the tower', 'Página 6 del diario y el plano de la torre'], stages: [chocolate, serra, cadeirinha, visita, planta, ladeira, maisUm] };
