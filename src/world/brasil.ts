// Brazil inside São Telmo: streets named after the 26 states and the Federal District, and one food stall for each of them.
import { CIDADE } from './map.ts';

type T = readonly [string, string, string];
export interface Sabor {
  uf: string; estado: string; prato: string; /** counter model: sab_<k> */ k: 'tacho' | 'panela' | 'grelha' | 'suco' | 'doce' | 'mar';
  /** wished position, moved to the nearest free ground */ at: [number, number]; c1: number; c2: number; /** price in reais */ preco: number;
  /** who runs the stall */ nome: string; id: string; o?: Record<number, number>;
  /** spoken when the player walks up; the first text is the recorded one */ fala: T; /** true story told after the first bite */ fato: T;
}
const N = (uf: string, estado: string, prato: string, k: Sabor['k'], at: [number, number], c1: number, c2: number, preco: number, nome: string, id: string, o: Record<number, number>, fala: T, fato: T): Sabor => ({ uf, estado, prato, k, at, c1, c2, preco, nome, id, o, fala, fato });

/** North to south, the way the weather forecast reads the map. */
export const SABORES: Sabor[] = [
  N('RR', 'Roraima', 'Damurida', 'panela', [-1050, 150], 0x2466b8, 0xf4f1ea, 14, 'Dona Irani', 'p_blouse', { 12: 0xc8372c },
    ['Damurida, caldo de peixe com muita pimenta! Receita dos povos indígenas. Chora não, que já passa.', 'Damurida, fish broth with loads of pepper! An Indigenous recipe. Don’t cry, it’ll pass.', '¡Damurida, caldo de pescado con mucho ají! Receta de los pueblos indígenas. No llores, que ya se pasa.'],
    ['A damurida é dos povos Macuxi e Wapichana. No Monte Roraima, Brasil, Venezuela e Guiana se encontram.', 'Damurida comes from the Macuxi and Wapichana peoples. On Mount Roraima, Brazil, Venezuela and Guyana meet.', 'La damurida es de los pueblos macuxi y wapichana. En el monte Roraima se encuentran Brasil, Venezuela y Guyana.']),
  N('AP', 'Amapá', 'Camarão no bafo', 'mar', [-60, 610], 0x1f8a5b, 0xf3c22c, 22, 'Seu Benedito', 'p_old', {},
    ['Camarão no bafo, direto do Amazonas! Lá em Macapá, um gol fica no norte e o outro fica no sul!', 'Steamed shrimp, straight from the Amazon! Back in Macapá, one goal is in the north and the other is in the south!', '¡Camarones al vapor, directo del Amazonas! ¡Allá en Macapá, un arco queda en el norte y el otro en el sur!'],
    ['A linha do Equador corta Macapá. Dizem que ela passa bem no meio do campo do estádio Zerão.', 'The Equator runs through Macapá. They say it crosses the Zerão stadium right along the halfway line.', 'La línea del ecuador cruza Macapá. Dicen que pasa justo por la mitad de la cancha del estadio Zerão.']),
  N('AM', 'Amazonas', 'X-caboquinho', 'doce', [336, -92], 0xc8202c, 0x1f4fa0, 12, 'Seu Jander', 'p_tee', { 12: 0xf4f1ea },
    ['X-caboquinho! Pão, tucumã, queijo coalho e banana frita. E tu é Garantido ou é Caprichoso?', 'X-caboquinho! Bread, tucumã fruit, grilled cheese and fried banana. So, are you Garantido or Caprichoso?', '¡X-caboquinho! Pan, tucumá, queso y plátano frito. ¿Y tú eres de Garantido o de Caprichoso?'],
    ['Em Parintins, no meio da floresta, a cidade inteira se divide entre o boi vermelho e o boi azul.', 'In Parintins, deep in the rainforest, the whole town splits between the red ox and the blue ox.', 'En Parintins, en medio de la selva, toda la ciudad se divide entre el buey rojo y el buey azul.']),
  N('PA', 'Pará', 'Tacacá', 'panela', [120, 604], 0xc8202c, 0xf4f1ea, 15, 'Dona Naza', 'p_lady', { 12: 0xf4f1ea, 13: 0xc8372c },
    ['Égua, mana! Tacacá no tucupi, com jambu que treme a boca. Toma quente, que assim é que é bom!', 'Égua, sis! Tacacá in tucupi, with jambu that makes your mouth tingle. Drink it hot, that’s how it’s done!', '¡Égua, hermana! Tacacá en tucupí, con jambú que hace temblar la boca. ¡Tómalo caliente, que así es bueno!'],
    ['O jambu deixa a boca dormente. Em Belém, o tacacá se toma na cuia, no fim da tarde, depois da chuva.', 'Jambu makes your mouth go numb. In Belém, tacacá is sipped from a gourd in the late afternoon, after the rain.', 'El jambú adormece la boca. En Belém, el tacacá se toma en una calabaza, al final de la tarde, después de la lluvia.']),
  N('AC', 'Acre', 'Baixaria', 'panela', [-915, 886], 0xf3c22c, 0x1f8a4c, 13, 'Seu Chico', 'p_worker', {},
    ['Quer uma baixaria? Calma! É cuscuz com carne moída e ovo. E o Acre existe, viu?', 'Fancy some baixaria? Relax! It’s couscous with ground beef and egg. And yes, Acre exists!', '¿Quieres una baixaria? ¡Calma! Es cuscús con carne molida y huevo. Y el Acre existe, ¿eh?'],
    ['Na terra dos seringueiros, baixaria é café da manhã de mercado: cuscuz de milho, carne moída, ovo e cheiro-verde.', 'In rubber-tapper country, baixaria is a market breakfast: corn couscous, ground beef, egg and fresh herbs.', 'En tierra de caucheros, la baixaria es desayuno de mercado: cuscús de maíz, carne molida, huevo y hierbas.']),
  N('RO', 'Rondônia', 'Tambaqui na brasa', 'grelha', [22, 566], 0x1f4fa0, 0xf3c22c, 28, 'Seu Valdir', 'p_shirt', {},
    ['Tambaqui na brasa, banda inteira! Peixe grande igual às histórias da Madeira-Mamoré.', 'Charcoal-grilled tambaqui, a whole side! A fish as big as the tales of the Madeira-Mamoré railway.', '¡Tambaquí a la brasa, medio pescado entero! Tan grande como las historias del Madeira-Mamoré.'],
    ['Porto Velho nasceu de uma estrada de ferro no meio da selva, a Madeira-Mamoré, chamada de Ferrovia do Diabo.', 'Porto Velho was born from a railway through the jungle, the Madeira-Mamoré, known as the Devil’s Railroad.', 'Porto Velho nació de un ferrocarril en plena selva, el Madeira-Mamoré, llamado Ferrocarril del Diablo.']),
  N('TO', 'Tocantins', 'Chambari', 'panela', [500, -412], 0x1f5fb0, 0xf3c22c, 18, 'Dona Raimunda', 'p_dress', {},
    ['Chambari com arroz, cozido na pressão! E esse brilho aí é capim dourado, lá do Jalapão.', 'Chambari stew with rice, straight from the pressure cooker! And that shine is golden grass, from Jalapão.', '¡Chambari con arroz, hecho en olla a presión! Y ese brillo es capim dourado, del Jalapão.'],
    ['O capim dourado do Jalapão só pode ser colhido entre setembro e novembro. Vira bolsa, brinco e mandala.', 'Jalapão’s golden grass may only be picked from September to November. It becomes bags, earrings and mandalas.', 'El capim dourado del Jalapão solo se puede cosechar entre septiembre y noviembre. Se vuelve bolso, aro y mandala.']),
  N('MA', 'Maranhão', 'Arroz de cuxá', 'panela', [92, 380], 0x16161c, 0xc8202c, 17, 'Dona Conceição', 'p_lady', { 12: 0x2f9e57 },
    ['Arroz de cuxá, com vinagreira e camarão seco! E um reggae bem agarradinho pra acompanhar.', 'Cuxá rice, with sorrel leaves and dried shrimp! And a slow reggae, dancing close, to go with it.', '¡Arroz de cuxá, con vinagrera y camarón seco! Y un reggae bien pegadito para acompañar.'],
    ['São Luís é a capital brasileira do reggae, e por lá se dança coladinho. O bumba meu boi é patrimônio da humanidade.', 'São Luís is Brazil’s reggae capital, and there people dance it cheek to cheek. Its Bumba Meu Boi is World Heritage.', 'São Luís es la capital brasileña del reggae, y allá se baila pegadito. El Bumba Meu Boi es patrimonio de la humanidad.']),
  N('PI', 'Piauí', 'Cajuína', 'suco', [-250, -176], 0x2f9e57, 0xf3c22c, 8, 'Seu Zé Filho', 'p_tee', { 12: 0xf3c969 },
    ['Cajuína geladinha, lá de Teresina! Cristalina, sem álcool e sem conversa fiada.', 'Ice-cold cajuína, all the way from Teresina! Crystal clear, no alcohol and no small talk.', '¡Cajuína bien fría, de Teresina! Cristalina, sin alcohol y sin cuentos.'],
    ['A cajuína é suco de caju clarificado e cozido na própria garrafa. É patrimônio cultural do Brasil.', 'Cajuína is clarified cashew-apple juice, cooked inside its own bottle. It is Brazilian cultural heritage.', 'La cajuína es jugo de cajú clarificado y cocido en su propia botella. Es patrimonio cultural de Brasil.']),
  N('CE', 'Ceará', 'Baião de dois', 'panela', [262, 300], 0x2f9e57, 0xf3c22c, 16, 'Dona Socorro', 'p_lady', { 12: 0xe8792b },
    ['Ô mulher, chega mais! Baião de dois com queijo coalho: o feijão casou com o arroz e ninguém separa!', 'Hey, woman, come closer! Baião de dois with grilled cheese: beans married rice and no one can part them!', '¡Mujer, acércate! Baião de dois con queso: ¡el frijol se casó con el arroz y nadie los separa!'],
    ['O prato virou música de Luiz Gonzaga e Humberto Teixeira. No Ceará, arroz e feijão dividem a mesma panela.', 'The dish became a song by Luiz Gonzaga and Humberto Teixeira. In Ceará, rice and beans share the same pot.', 'El plato se volvió canción de Luiz Gonzaga y Humberto Teixeira. En Ceará, arroz y frijoles comparten la olla.']),
  N('RN', 'Rio Grande do Norte', 'Ginga com tapioca', 'tacho', [858, -250], 0x2f9e57, 0xf4f1ea, 12, 'Seu Naldo', 'p_beach', {},
    ['Ginga com tapioca, boy! Peixinho frito dentro da tapioca, lá da Redinha. Bom que só!', 'Ginga with tapioca, boy! Little fried fish inside a tapioca crepe, from Redinha beach. So good!', '¡Ginga con tapioca, boy! Pescaditos fritos dentro de la tapioca, de la playa de Redinha. ¡Riquísimo!'],
    ['Nas dunas de Natal, antes de o bugue sair, o motorista pergunta: com emoção ou sem emoção?', 'On the dunes of Natal, before the buggy leaves, the driver asks: with thrills or without thrills?', 'En las dunas de Natal, antes de salir el buggy, el chofer pregunta: ¿con emoción o sin emoción?']),
  N('PB', 'Paraíba', 'Cuscuz com carne de sol', 'panela', [148, 330], 0xc8202c, 0x16161c, 15, 'Dona Biu', 'p_lady', { 12: 0xf4f1ea, 13: 0x6a3d9a },
    ['Oxente, entre! Cuscuz com carne de sol e nata. Em Campina Grande tem o maior São João do mundo, visse?', 'Oxente, come in! Couscous with sun-dried beef and cream. Campina Grande has the biggest São João in the world, you know?', '¡Oxente, pasa! Cuscús con carne de sol y nata. En Campina Grande está el mayor São João del mundo, ¿viste?'],
    ['O São João de Campina Grande dura mais de trinta dias, com forró toda noite, fogueira e bandeirinha.', 'The São João festival in Campina Grande lasts over thirty days, with forró every night, bonfires and bunting.', 'El São João de Campina Grande dura más de treinta días, con forró cada noche, hoguera y banderines.']),
  N('PE', 'Pernambuco', 'Bolo de rolo', 'doce', [52, 372], 0x1f4fa0, 0xf4f1ea, 10, 'Dona Lia', 'p_dress', { 12: 0xf3c22c },
    ['Bolo de rolo, bem fininho! Se desenrolar, dá daqui até Olinda, visse, minha filha?', 'Bolo de rolo, rolled so thin! Unroll it and it reaches all the way to Olinda, you hear, my dear?', '¡Bolo de rolo, bien finito! Si lo desenrollas, llega hasta Olinda, ¿viste, mi hija?'],
    ['É patrimônio de Pernambuco: camadas finíssimas com goiabada. Só não vale chamar de rocambole.', 'It is Pernambuco’s heritage: paper-thin layers with guava paste. Just never call it a Swiss roll.', 'Es patrimonio de Pernambuco: capas finísimas con guayaba. Pero nunca lo llames brazo de gitano.']),
  N('AL', 'Alagoas', 'Caldinho de sururu', 'panela', [852, 332], 0xc8202c, 0x2466b8, 11, 'Seu Cícero', 'p_beach', {},
    ['Sururu fresquinho, da lagoa Mundaú! Levanta até defunto, minha filha!', 'Fresh sururu mussels, from the Mundaú lagoon! It could wake the dead, my dear!', '¡Sururu fresquito, de la laguna Mundaú! ¡Levanta hasta a un muerto, mi hija!'],
    ['O sururu das lagoas de Maceió é patrimônio de Alagoas, e o caldinho é servido no copo, pelando.', 'Sururu mussels from Maceió’s lagoons are Alagoas heritage, and the broth is served piping hot in a cup.', 'El sururu de las lagunas de Maceió es patrimonio de Alagoas, y el caldito se sirve en vaso, hirviendo.']),
  N('SE', 'Sergipe', 'Caranguejo', 'mar', [-470, 366], 0x2f9e57, 0xf3c22c, 20, 'Dona Marluce', 'p_blouse', {},
    ['Caranguejo no capricho! Pega o martelinho e não tenha pressa. Em Aracaju é assim que se conversa.', 'Crab, done right! Grab the little hammer and take your time. In Aracaju, that’s how people talk.', '¡Cangrejo bien hecho! Agarra el martillito y no tengas prisa. En Aracaju así es como se conversa.'],
    ['Na Orla de Atalaia, a mesa de caranguejo vai até tarde. E o amendoim cozido é patrimônio de Sergipe.', 'On the Atalaia seafront, a crab table lasts till late. And boiled peanuts are part of Sergipe’s heritage.', 'En la costanera de Atalaia, la mesa de cangrejo dura hasta tarde. Y el maní hervido es patrimonio de Sergipe.']),
  N('BA', 'Bahia', 'Acarajé', 'tacho', [84, 326], 0xf4f1ea, 0x2466b8, 16, 'Baiana Dadá', 'p_lady', { 12: 0xfbfaf4, 13: 0xfbfaf4, 15: 0xf4e3b0 },
    ['Acarajé quentinho, minha rainha! Quente ou frio? Quente é com pimenta, viu?', 'Hot acarajé, my queen! Hot or cold? Hot means with pepper, okay?', '¡Acarajé calentito, mi reina! ¿Caliente o frío? Caliente es con picante, ¿eh?'],
    ['O ofício das baianas de acarajé é patrimônio cultural do Brasil desde 2005. E “quente” quer dizer apimentado.', 'The craft of Bahia’s acarajé women has been Brazilian heritage since 2005. And “hot” there means spicy.', 'El oficio de las bahianas del acarajé es patrimonio de Brasil desde 2005. Y “caliente” quiere decir picante.']),
  N('MT', 'Mato Grosso', 'Pacu assado', 'grelha', [-34, -62], 0x1f4fa0, 0xf3c22c, 26, 'Seu Benê', 'p_worker', {},
    ['Pacu assado com farofa de couve! Quem come cabeça de pacu não sai mais de Cuiabá!', 'Roast pacu with collard farofa! Whoever eats a pacu’s head never leaves Cuiabá again!', '¡Pacú asado con farofa de col! ¡Quien come cabeza de pacú no se va más de Cuiabá!'],
    ['É ditado cuiabano: comeu a cabeça do pacu, casa e fica. O Pantanal começa logo ali.', 'It’s a Cuiabá saying: eat the pacu’s head and you’ll marry and stay. The Pantanal starts just down the road.', 'Es un dicho de Cuiabá: si comes la cabeza del pacú, te casas y te quedas. El Pantanal empieza ahí nomás.']),
  N('DF', 'Distrito Federal', 'Churrasquinho', 'grelha', [420, 34], 0xf4f1ea, 0x2f9e57, 9, 'Véi Maurão', 'p_tee', { 12: 0x2f3a46 },
    ['Fala, véi! Churrasquinho na entrequadra. Pega o Eixão, faz a tesourinha, passa o balão e chegou!', 'What’s up, véi! Skewers between the blocks. Take the Eixão, do the little scissors, go round the balloon and you’re there!', '¡Qué tal, véi! Brochetas entre las cuadras. ¡Toma el Eixão, haz la tijerita, pasa el globo y llegaste!'],
    ['Vista do alto, Brasília parece um avião. Lá, rotatória é balão e trevo é tesourinha.', 'Seen from above, Brasília looks like an airplane. There, a roundabout is a balloon and a cloverleaf is a little scissors.', 'Vista desde arriba, Brasilia parece un avión. Allá, la rotonda es globo y el trébol es tijerita.']),
  N('GO', 'Goiás', 'Pamonha', 'doce', [206, -528], 0x2f9e57, 0xf3c22c, 9, 'Dona Divina', 'p_lady', { 12: 0xf3c969 },
    ['Pamonha, pamonha, pamonha! De sal, de doce e com pequi. Só não morde o caroço, sô!', 'Pamonha, pamonha, pamonha! Salty, sweet or with pequi. Just don’t bite the pit!', '¡Pamonha, pamonha, pamonha! Salada, dulce o con pequi. ¡Pero no muerdas el carozo!'],
    ['O caroço do pequi é cheio de espinhos por dentro. Se rói com cuidado e nunca se morde.', 'A pequi pit is full of thorns inside. You gnaw it carefully and never, ever bite.', 'El carozo del pequi está lleno de espinas por dentro. Se roe con cuidado y nunca se muerde.']),
  N('MS', 'Mato Grosso do Sul', 'Sobá e tereré', 'suco', [660, -478], 0x2f9e57, 0x1f5fb0, 19, 'Seu Oshiro', 'p_shirt', {},
    ['Sobá de Campo Grande, tá? E um tereré gelado, que hoje o sol não tá de brincadeira.', 'Campo Grande sobá noodles, okay? And an ice-cold tereré, because the sun is not kidding today.', '¿Sobá de Campo Grande, sí? Y un tereré helado, que hoy el sol no está jugando.'],
    ['O sobá veio de Okinawa e virou patrimônio de Campo Grande. O tereré, mate com água gelada, vem dos guaranis.', 'Sobá came from Okinawa and became Campo Grande’s heritage. Tereré, mate with ice water, comes from the Guarani.', 'El sobá vino de Okinawa y es patrimonio de Campo Grande. El tereré, mate con agua helada, viene de los guaraníes.']),
  N('MG', 'Minas Gerais', 'Pão de queijo', 'doce', [-1021, 62], 0xc8202c, 0xf4f1ea, 8, 'Dona Cota', 'p_lady', { 12: 0xb56576 },
    ['Ô trem bão! Pão de queijo saindo agora, uai. Senta aí e toma um cafezim.', 'Now that’s a good thing! Cheese bread fresh out of the oven, uai. Sit down and have a little coffee.', '¡Qué cosa buena! Pan de queso recién salido, uai. Siéntate y toma un cafecito.'],
    ['Em Minas, qualquer coisa é “trem”, menos o trem. O modo de fazer queijo artesanal é patrimônio da humanidade.', 'In Minas, anything can be called a “train”, except a train. Its artisanal cheese-making is World Heritage.', 'En Minas, cualquier cosa es un “tren”, menos el tren. Su queso artesanal es patrimonio de la humanidad.']),
  N('ES', 'Espírito Santo', 'Moqueca capixaba', 'panela', [-176, 612], 0x5cb3e8, 0xea8ab0, 27, 'Dona Penha', 'p_blouse', { 12: 0x5cb3e8 },
    ['Moqueca capixaba, sem dendê e sem leite de coco! O resto é peixada, minha filha!', 'Capixaba moqueca, no palm oil and no coconut milk! The rest is just fish stew, my dear!', '¡Moqueca capixaba, sin dendê y sin leche de coco! ¡Lo demás es guiso de pescado, mi hija!'],
    ['As paneleiras de Goiabeiras, que fazem a panela de barro, foram o primeiro patrimônio imaterial do Brasil.', 'The women potters of Goiabeiras, who make the clay pot, were Brazil’s first intangible heritage.', 'Las alfareras de Goiabeiras, que hacen la olla de barro, fueron el primer patrimonio inmaterial de Brasil.']),
  N('RJ', 'Rio de Janeiro', 'Mate e biscoito de polvilho', 'suco', [866, 34], 0xf4f1ea, 0x2466b8, 10, 'Seu Jorginho', 'p_beach', {},
    ['Olha o mate! Olha o biscoito! Mate geladinho com limão, mermã! Vai querer doce ou salgado?', 'Get your mate! Get your biscuits! Ice-cold mate with lime, sis! Sweet or salty?', '¡Llegó el mate! ¡Llegaron las galletas! ¡Mate helado con limón, hermana! ¿Dulce o salado?'],
    ['Os vendedores de mate, com um galão de metal em cada ombro, são patrimônio cultural das praias cariocas.', 'The mate sellers, with a metal drum on each shoulder, are part of the cultural heritage of Rio’s beaches.', 'Los vendedores de mate, con un bidón de metal en cada hombro, son patrimonio cultural de las playas de Río.']),
  N('SP', 'São Paulo', 'Pastel de feira', 'tacho', [438, 236], 0x16161c, 0xf4f1ea, 12, 'Seu Tadashi', 'p_shirt', { 12: 0xf4f1ea },
    ['Ô, meu! Pastel de feira, sequinho! De carne, de queijo ou de palmito? Moça bonita não paga... mas também não leva!', 'Hey, meu! Street-market pastel, nice and crisp! Beef, cheese or hearts of palm? Pretty girls don’t pay... but they don’t get one either!', '¡Eh, meu! ¡Pastel de feria, bien crocante! ¿Carne, queso o palmito? La chica linda no paga... ¡pero tampoco se lo lleva!'],
    ['Toda feira livre de São Paulo termina na barraca do pastel, herança de imigrantes chineses e japoneses.', 'Every São Paulo street market ends at the pastel stall, a legacy of Chinese and Japanese immigrants.', 'Toda feria de São Paulo termina en el puesto de pastel, herencia de inmigrantes chinos y japoneses.']),
  N('PR', 'Paraná', 'Barreado', 'panela', [-982, -396], 0x2f9e57, 0xf4f1ea, 21, 'Seu Kowalski', 'p_old', {},
    ['Vai um barreado, daí? Cozinhou o dia inteiro, vedado com pirão. Leite quente dá dor de dente na gente!', 'How about some barreado? It cooked all day, sealed with manioc paste. Leite quente dá dor de dente na gente!', '¿Un barreado? Se cocinó todo el día, sellado con masa de mandioca. ¡Leite quente dá dor de dente na gente!'],
    ['No litoral do Paraná, o barreado passa horas na panela de barro fechada com massa de farinha de mandioca.', 'On the coast of Paraná, barreado spends hours in a clay pot sealed shut with cassava-flour dough.', 'En la costa de Paraná, el barreado pasa horas en una olla de barro sellada con masa de harina de mandioca.']),
  N('SC', 'Santa Catarina', 'Ostra', 'mar', [664, 508], 0xc8202c, 0x2f9e57, 24, 'Seu Manezinho', 'p_florida', {},
    ['Ostra fresquinha, da Ilha! Abri agora mesmo, ó. Se qués, qués; se não qués, diz!', 'Fresh oysters, from the Island! Opened them just now, look. If you want, you want; if you don’t, say so!', '¡Ostras frescas, de la Isla! Las abrí ahora mismo. Si quieres, quieres; si no quieres, ¡dilo!'],
    ['Santa Catarina colhe quase todas as ostras do Brasil. No inverno, a praia inteira ajuda a puxar a rede da tainha.', 'Santa Catarina harvests nearly all of Brazil’s oysters. In winter, the whole beach helps haul in the mullet net.', 'Santa Catarina cosecha casi todas las ostras de Brasil. En invierno, toda la playa ayuda a tirar de la red de la lisa.']),
  N('RS', 'Rio Grande do Sul', 'Churrasco e chimarrão', 'grelha', [372, -704], 0x2f9e57, 0xc8202c, 29, 'Seu Gaudério', 'p_old', { 12: 0xf4f1ea, 13: 0x3a3a44, 15: 0xc8202c },
    ['Bah, tchê! Costela no fogo de chão há seis horas. Puxa um banco e toma um mate, guria!', 'Bah, tchê! Ribs over the ground fire for six hours now. Pull up a stool and have some mate, girl!', '¡Bah, tchê! Costilla al fuego de suelo hace seis horas. ¡Arrima un banco y tómate un mate, gurisa!'],
    ['Na roda de chimarrão, ninguém mexe na bomba. E só se agradece quando não se quer mais.', 'In a mate circle, nobody touches the metal straw. And you only say thanks when you don’t want any more.', 'En la ronda de mate, nadie toca la bombilla. Y solo se agradece cuando ya no se quiere más.']),
];

/** Streets of the grid carry the names of the states, as in Belo Horizonte; the old town keeps the names every Brazilian town has. */
export function streetName(n: string, x: number, z: number): string {
  if (CIDADE.monta) return n;
  switch (n) {
    case 'Av. da Candeia': return z < -300 ? 'Av. Brasília' : 'Av. Goiás';
    case 'Rua das Mangueiras': return z < -350 ? 'Rua Paraíba' : 'Rua Pernambuco';
    case 'Av. das Palmeiras': return z < -300 ? 'Av. Roraima' : 'Av. Amazonas';
    case 'Rua do Observatório': return z < -300 ? 'Rua Ceará' : z < 200 ? 'Rua Rio Grande do Norte' : 'Rua Sergipe';
    case 'Av. Atlântida': return z < -300 ? 'Av. Amapá' : 'Av. Bahia';
    case 'Rua das Conchas': return z < -300 ? 'Rua Maranhão' : z < -50 ? 'Rua Piauí' : z < 250 ? 'Rua Alagoas' : 'Rua das Conchas';
    case 'Rua da Ladeira': return 'Rua Espírito Santo';
    case 'Av. do Aeroclube': return 'Av. Santos Dumont';
    case 'Rua das Dunas': return x < 390 ? 'Rua Mato Grosso' : 'Rua Mato Grosso do Sul';
    case 'Rua dos Coqueiros': return x < 610 ? 'Rua Tocantins' : 'Rua Pará';
    case 'Av. do Vento': return 'Av. São Paulo';
    case 'Rua do Comércio': return x < 390 ? 'Rua Paraná' : 'Rua Santa Catarina';
    case 'Rua da Imprensa': return x < 390 ? 'Rua Rio Grande do Sul' : 'Rua Quinze de Novembro';
    case 'Av. Central': return 'Av. Brasil';
    case 'Rua do Teatro': return x < 610 ? 'Rua Rio de Janeiro' : 'Rua Minas Gerais'; // Minas has no coast, so its street runs down to the beach
    case 'Av. Velha': return 'Av. Sete de Setembro';
    case 'Rua do Farolete': return 'Rua Rondônia';
    case 'Rua do Atalho': return 'Rua Acre';
    case 'Rua do Salitre': return 'Rua Direita'; // the crooked one, of course
    case 'Rua do Cais': return 'Rua Treze de Maio';
    case 'Rodovia Costa-Serra': return 'Rodovia BR-101';
    case 'Av. da Orla': return 'Av. Beira-Mar';
    default: return n;
  }
}
/** Streets that must exist somewhere in the city, one per federative unit. */
export const UF_STREETS = ['Acre', 'Alagoas', 'Amapá', 'Amazonas', 'Bahia', 'Ceará', 'Brasília', 'Espírito Santo', 'Goiás', 'Maranhão', 'Mato Grosso', 'Mato Grosso do Sul', 'Minas Gerais', 'Pará', 'Paraíba', 'Paraná', 'Pernambuco', 'Piauí', 'Rio de Janeiro', 'Rio Grande do Norte', 'Rio Grande do Sul', 'Rondônia', 'Roraima', 'Santa Catarina', 'São Paulo', 'Sergipe', 'Tocantins'];
