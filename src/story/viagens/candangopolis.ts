// Chapter 3, Candangópolis: who lets a company touch the sirens? A file has vanished, and files do not walk by themselves.
import type { Txt } from '../../core/i18n.ts';
import { V, head, street, tips } from '../kit.ts';
import type { Def, Flow, Run } from '../run.ts';
import { amigo, ataca, caca, capangas, conversa, encontro, espera, livre, pagina, perdeu, perto } from './comum.ts';

const CARRO: Txt = ['O carro ficou destruído.', 'The car was destroyed.', 'El coche quedó destruido.'];
const carro = (m: Run, x: number, z: number, tx: number, tz: number, right?: number) => espera(m, 'carro', 'pipoca', x, z, [tx, tz], { c1: 0xe9e4d6, c2: 0x2f5f8f, must: CARRO, right });

function* protocolo(m: Run): Flow {
  const c = m.spot('catedral'), at = perto(m, c, 0, 2.2);
  yield* encontro(m, 'lourdes', at, ['Encontre a Dona Lourdes na porta da catedral', 'Meet Dona Lourdes at the cathedral door', 'Encuentra a Doña Lourdes en la puerta de la catedral'], [
    ['lourdes', 'Senha?', 'Number?', '¿Número?'],
    ['teo', 'Que senha?', 'What number?', '¿Qué número?'],
    ['lourdes', 'Brincadeira. Trinta anos de balcão, minha filha. A gente fica assim.', 'Just kidding. Thirty years behind a counter, my dear. It does this to you.', 'Es broma. Treinta años de mostrador, hija. Una queda así.'],
    ['lourdes', 'Teu pai fez um pedido por escrito: quem autorizou uma firma a mexer nas sirenes da Defesa Civil?', 'Your father filed a written request: who authorised a company to touch the Civil Defence sirens?', 'Tu padre hizo un pedido por escrito: ¿quién autorizó a una empresa a tocar las sirenas de Defensa Civil?'],
    ['teo', 'E quem autorizou?', 'And who did?', '¿Y quién la autorizó?'],
    ['lourdes', 'O processo sumiu. Só que processo não some, filha. Alguém carrega.', 'The file vanished. But files don’t vanish, dear. Somebody carries them.', 'El expediente desapareció. Pero los expedientes no desaparecen, hija. Alguien se los lleva.'],
    ['lourdes', 'Hoje, às cinco, quem carregou vai encontrar um sargento na Torre. Carro preto, sai do Congresso.', 'Today at five, the one who took it is meeting a sergeant at the Tower. Black car, leaving from the Congress.', 'Hoy, a las cinco, el que se lo llevó se encuentra con un sargento en la Torre. Coche negro, sale del Congreso.'],
    ['nando', 'Sargento Brito.', 'Sergeant Brito.', 'El sargento Brito.'],
    ['lourdes', 'Eu não disse nada. Eu sou só o protocolo.', 'I said nothing. I’m only the front desk.', 'Yo no dije nada. Yo solo soy la ventanilla.'],
  ]);
}
/** Behind the black car along the great avenue: near enough to see it, far enough not to be seen. */
function* rabo(m: Run): Flow {
  const d = m.spot('congresso'), t = m.spot('torre'), c = m.spot('catedral');
  const k = carro(m, c.x, c.z, d.x, d.z, 0.5);
  const a = espera(m, 'alvo', 'vendaval', d.x - 40, d.z + 30, [t.x, t.z], { c1: 0x0d0f12, c2: 0x20242a, must: CARRO });
  const D = m.driver(a, 'assessor', 'p_suit'), assessor = a.driver;
  D.set('parar');
  yield* m.ride(k, ['Entre no carro, ao lado da catedral', 'Get in the car beside the cathedral', 'Sube al coche junto a la catedral']);
  yield* m.scene(function* () { const b = a.v.b.p; m.cam(V(b.x + 9, b.y + 3.2, b.z + 9), V(b.x, b.y + 1, b.z), 5, V(b.x + 6, b.y + 2.4, b.z + 8), undefined, 44); yield* m.say(['nando', 'Carro preto, chapa fria. É esse. Eu dirigi atrás de gente assim muito tempo.', 'Black car, fake plates. That’s the one. I spent a long time driving behind people like that.', 'Coche negro, placa falsa. Es ese. Pasé mucho tiempo manejando detrás de gente así.']); });
  perdeu(m, k);
  const mk = m.mark(() => a.v.b.p, 'pessoa', 24, false);
  mk.seguir = true;
  m.goal(['Siga o carro preto sem chegar perto demais', 'Follow the black car without getting too close', 'Sigue al coche negro sin acercarte demasiado']);
  let longe = 0, colado = 0;
  m.bar(['Desconfiança', 'Suspicion', 'Sospecha'], () => Math.min(1, colado / 5));
  m.never(() => colado > 5 || a.driver !== assessor || !!assessor?.dead, ['O motorista percebeu e foi embora.', 'The driver noticed and left.', 'El conductor se dio cuenta y se fue.']);
  m.never(() => longe > 12, ['Você perdeu o carro preto de vista.', 'You lost sight of the black car.', 'Perdiste de vista el coche negro.']);
  // The cathedral is over 300 m from Congress. The meeting can't start
  // until the player has had time to drive there and identify the car.
  yield () => m.auto || (!!m.g.player.auto && m.dist(a.v.b.p) <= 70);
  tips(m, [[0.5, ['Fique a uns 30 metros. Se a barra encher, ele percebe. Se o carro sumir, perdeu.', 'Stay about 30 metres behind. If the bar fills up, he notices. If the car gets away, you lose it.', 'Quédate a unos 30 metros. Si la barra se llena, se da cuenta. Si el coche se pierde, fallaste.'], 9]]);

  // The tower sits in a park more than 50 m from the westbound avenue.
  // Both routing and arrival must use the same point on the road.
  const fim = street(m, t.x, t.z, [t.x - 40, t.z]);
  D.goTo(fim.x, fim.z);
  let parado = 0, tempo = 0;
  yield () => {
    const p = a.v.b.p, l = m.dist(p), falta = Math.hypot(p.x - fim.x, p.z - fim.z), dt = m.dt;
    tempo += dt;
    if (m.auto && tempo > 9) return true;
    const fila = a.v.speedAbs < 0.6 && (D.why === 'sinal' || D.why === 'cruz' || D.why === 'carro');
    colado = Math.max(0, colado + (l < (fila ? 6 : 13) && !m.auto ? dt : -dt * 0.7));
    longe = l > 170 && !m.auto ? longe + dt : 0;
    D.top = l > 95 ? 6.5 : l > 60 ? 9 : 12.5;
    parado = a.v.speedAbs < 0.6 ? parado + dt : 0;
    if (falta < 16 || (falta < 45 && parado > 6)) {
      if (D.mode !== 'parar') D.set('parar');
      return l < 95;
    }
    if (D.mode !== 'rota' || (parado > 14 && D.why !== 'sinal')) {
      D.locate();
      D.goTo(fim.x, fim.z);
      parado = 0;
    }
    return false;
  };
  m.unmark(mk);
  D.set('parar');
}
function* flagra(m: Run): Flow {
  const g = m.g, t = m.spot('torre'), a = perto(m, t, 7, 7), [x, z] = livre(m, a.x, a.z, a.y), h = head(x, z, t.x, t.z), b = m.actor('brito', x, z, h + 0.6, { y: a.y, loop: 'conversa' }), q = perto(m, { x, z, r: h + 0.6, y: a.y }, 0, 1.6), [ax, az] = livre(m, q.x, q.z, a.y), s = m.actor('assessor2', ax, az, head(ax, az, x, z), { id: 'p_suit', y: a.y, loop: 'ouve' }); b.eyes = s.p; s.eyes = b.p;
  const L = m.foes.filter((f) => !f.p.gone && !f.p.dead && !f.p.auto); if (!L.length) capangas(m, x, z, a.y, 3, 'pistola', { raio: 12, de: h, squad: 'torre' }).forEach((f, i) => { f.view = 13; f.route = [0, 1].map((k) => { const [i1, j1] = livre(m, f.p.p.x + (k ? 5 : -3) * (i % 2 ? 1 : -1), f.p.p.z + (k ? 4 : -4), a.y); return { x: i1, y: a.y, z: j1 }; }); });
  let visto = false; m.squad('torre').onAlarm = () => { if (visto) return; visto = true; g.audio?.music('acao'); m.chat(['capanga', 'Tem alguém com uma câmera ali! Pega!', 'There’s somebody with a camera over there! Get them!', '¡Hay alguien con una cámara allí! ¡Agárrenlos!']); };
  tips(m, [[0.3, ['Desça do carro e chegue agachando com {abaixar}. Os guardas têm cones no mapa.', 'Leave the car and sneak up with {abaixar}. The guards have cones on the map.', 'Baja del coche y acércate agachándote con {abaixar}. Los guardias tienen conos en el mapa.'], 9]]); yield* m.photo(V(x, a.y, z), 21, ['Fotografe o encontro na base da Torre', 'Photograph the meeting at the foot of the Tower', 'Fotografía el encuentro al pie de la Torre']); m.bag.furtivo = visto ? 0 : 1; if (!visto) { g.player.money += 800; g.hud?.toast(['Ninguém te viu', 'Nobody saw you', 'Nadie te vio'], '+ R$ 800', 'bonus'); }
  m.chat(['brito', 'O comandante perguntou demais. A filha dele não vai ter tempo de perguntar.', 'The captain asked too many questions. His daughter won’t have time to ask any.', 'El comandante preguntó demasiado. Su hija no tendrá tiempo de preguntar.'], ['teo', 'Peguei os dois na mesma foto. Vamos embora daqui.', 'I got them both in one picture. Let’s get out of here.', 'Los tengo a los dos en la misma foto. Vámonos de aquí.']); ataca(m, m.foes.filter((f) => !f.p.dead && !f.p.gone && !f.p.auto));
}
function* fuga(m: Run): Flow {
  const t = m.spot('torre'), r = m.spot('rodoviaria'), k = carro(m, t.x, t.z, r.x, r.z); m.g.audio?.music('acao'); yield* m.ride(k, ['Volte para o carro', 'Get back to the car', 'Vuelve al coche']); caca(m, { n: 2, total: 4, every: 9, delay: 3 }, 'nando'); const s = street(m, r.x, r.z, [r.x + 40, r.z]);
  yield* m.reach(V(s.x, s.y, s.z), 14, ['Fuja pelo Eixo até a rodoviária', 'Escape along the avenue to the bus station', 'Escapa por el Eje hasta la terminal'], { car: k, slow: true }); m.g.audio?.music(null);
}
function* carimbo(m: Run): Flow {
  const g = m.g, r = m.spot('rodoviaria'), at = perto(m, r, 0, 1.4); m.g.audio?.music(null); const c = amigo(m, 'lourdes', at); void c; yield* m.reach(V(at.x, at.y, at.z), 3.2, ['Mostre a foto para a Dona Lourdes', 'Show the picture to Dona Lourdes', 'Muéstrale la foto a Doña Lourdes'], { foot: true, kind: 'pessoa' });
  yield* m.scene(function* () {
    const [x, z] = livre(m, ...((): [number, number] => { const q = perto(m, at, 0, 1.75); return [q.x, q.z]; })(), at.y); m.put(x, z, head(x, z, at.x, at.z), at.y); yield 0.3;
    yield* conversa(m, 'lourdes', ['lourdes', 'Com foto é outra coisa. Com foto, o processo reaparece que é uma beleza.', 'With a picture it’s another story. With a picture, files turn up beautifully.', 'Con foto es otra cosa. Con foto, el expediente reaparece que da gusto.'], ['lourdes', 'E toma. Teu pai deixou isto comigo e pediu recibo. Eu dei o recibo.', 'And here. Your father left this with me and asked for a receipt. I gave him the receipt.', 'Y toma. Tu padre me dejó esto y pidió recibo. Yo le di el recibo.']);
    yield* pagina(m, 2, ['Dia 9, Candangópolis. O papel que entrega as sirenes tem uma assinatura só, e quem assinou não leu. Comprar um carimbo sai mais barato do que comprar um bairro. Mas a firma manda cobrador de casa em casa. Cobrador sabe de quem é a mão.', 'Day 9, Candangópolis. The paper that hands over the sirens has a single signature, and whoever signed it didn’t read it. Buying a rubber stamp is cheaper than buying a neighbourhood. But the company sends a collector from door to door. A collector knows whose hand it is.', 'Día 9, Candangópolis. El papel que entrega las sirenas tiene una sola firma, y quien firmó no leyó. Comprar un sello sale más barato que comprar un barrio. Pero la empresa manda un cobrador de casa en casa. El cobrador sabe de quién es la mano.']);
    yield* conversa(m, 'lourdes', ['teo', 'O cobrador. Tem um lá no Morro, em São Telmo.', 'The collector. There’s one up on the Hill, in São Telmo.', 'El cobrador. Hay uno en el Morro, en São Telmo.'], ['lourdes', 'Então volta e pergunta pra ele. Com educação. Se não resolver, sem educação.', 'Then go back and ask him. Politely. If that doesn’t work, not politely.', 'Entonces vuelve y pregúntale. Con educación. Si no funciona, sin educación.']); void g;
  });
}
export const CANDANGOPOLIS: Def = { id: 'v3', n: 3, cidade: 'candangopolis', title: ['Processo Não Some', 'Files Don’t Vanish', 'Los Expedientes No Desaparecen'], who: 'binho', at: 'catedral', brief: ['Quem deixa uma firma mexer em sirene? Isso tem carimbo de Candangópolis. Fala com a Dona Lourdes, do protocolo.', 'Who lets a company touch the sirens? That has a Candangópolis stamp on it. Talk to Dona Lourdes, at the front desk.', '¿Quién deja que una empresa toque las sirenas? Eso lleva un sello de Candangópolis. Habla con Doña Lourdes, la de la ventanilla.'], reward: 1300, need: [], hour: 16.2, weather: 'limpo', par: 560, gift: ['Página 2 do diário', 'Page 2 of the logbook', 'Página 2 del diario'], stages: [protocolo, rabo, flagra, fuga, carimbo] };
