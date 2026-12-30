// What one hears in the emergency clinic: the board that calls the numbers, the front desk, the nurse, the doctor, the pharmacy, and everybody who has been waiting since yesterday.
import type { Txt } from '../core/i18n.ts';

export type Voz = 'painel' | 'atendente' | 'enfermeiro' | 'medica' | 'motorista' | 'freguesa' | 'fregues';
export const PAINEL: Record<'triagem' | 'medica', Txt> = {
  triagem: ['Senha G cento e quarenta e sete, triagem.', 'Ticket G one hundred and forty-seven, triage.', 'Turno G ciento cuarenta y siete, triaje.'],
  medica: ['Senha G cento e quarenta e sete, consultório um.', 'Ticket G one hundred and forty-seven, room one.', 'Turno G ciento cuarenta y siete, consultorio uno.'],
};
export const RECEPCAO: Record<'oi' | 'caiu' | 'voltou' | 'cartao', Txt> = {
  oi: ['Tira a senha ali no totem, minha flor, e pode sentar.', 'Take a ticket from that machine, dear, and have a seat.', 'Saca un turno en esa máquina, corazón, y siéntate.'],
  caiu: ['O sistema caiu. Mas calma, gente, que ele já caiu pior.', 'The system is down. But don’t worry, people, it has been down worse than this.', 'Se cayó el sistema. Pero calma, gente, que ya se cayó peor.'],
  voltou: ['O sistema voltou! Voltou... Não, gente. Caiu de novo.', 'The system is back! It’s back... No, people. It’s down again.', '¡Volvió el sistema! Volvió... No, gente. Se cayó de nuevo.'],
  cartao: ['Cartão do SUS e documento com foto. Não tem? A gente dá um jeito.', 'Health card and photo ID. You don’t have them? We’ll work something out.', 'Tarjeta de salud y documento con foto. ¿No tienes? Ya nos arreglamos.'],
};
export type Cor = 'azul' | 'verde' | 'amarela' | 'vermelha';
export const TRIAGEM: Record<'senta' | Cor, Txt> = {
  senta: ['Senta aqui. Deixa eu ver essa pressão.', 'Sit down here. Let me check that blood pressure.', 'Siéntate aquí. Déjame ver esa presión.'],
  azul: ['Você está melhor do que eu, que virei a noite. Pulseira azul. Espero que tenha trazido um livro.', 'You’re doing better than me, and I’ve been up all night. Blue wristband. I hope you brought a book.', 'Estás mejor que yo, que no dormí en toda la noche. Pulsera azul. Espero que hayas traído un libro.'],
  verde: ['Pulseira verde. Umas duas horinhas. Talvez três.', 'Green wristband. A couple of hours. Maybe three.', 'Pulsera verde. Unas dos horitas. Quizá tres.'],
  amarela: ['Pulseira amarela. Já, já te chamam.', 'Yellow wristband. They’ll call you in no time.', 'Pulsera amarilla. Enseguida te llaman.'],
  vermelha: ['Pulseira vermelha! Direto pro consultório um, sem senha e sem fila!', 'Red wristband! Straight to room one, no ticket and no queue!', '¡Pulsera roja! ¡Directo al consultorio uno, sin turno y sin fila!'],
};
export const MEDICA: Record<'senta' | 'raiox' | 'quebrado' | 'alta' | 'atestado', Txt> = {
  senta: ['Pode sentar. Respira fundo. De novo. Hum...', 'Have a seat. Breathe in. Again. Hmm...', 'Siéntate. Respira hondo. Otra vez. Mmm...'],
  raiox: ['Quero ver isso por dentro. Faz um raio X pra mim: é no corredor, na porta amarela.', 'I want to see that from the inside. Get me an X-ray: it’s down the corridor, the yellow door.', 'Quiero ver eso por dentro. Hazme una radiografía: es en el pasillo, la puerta amarilla.'],
  quebrado: ['Quebrado? Ainda? Então vai no olhômetro mesmo.', 'Broken? Still? Then I’ll just have to eyeball it.', '¿Rota? ¿Todavía? Entonces va a ojo nomás.'],
  alta: ['Diz trinta e três. Isso. Quebrada, aqui, só a máquina. Bebe bastante água e vai com calma.', 'Say ninety-nine. That’s it. The only broken thing here is the machine. Drink plenty of water and take it easy.', 'Di treinta y tres. Eso. Aquí lo único roto es la máquina. Toma mucha agua y ve con calma.'],
  atestado: ['Você não tem nada. Mas já que esperou tanto, leva um atestado de um dia.', 'There’s nothing wrong with you. But since you waited so long, here’s a sick note for one day.', 'No tienes nada. Pero ya que esperaste tanto, llévate un justificante de un día.'],
};
export const FARMACIA: Txt = ['Dipirona acabou. Soro acabou. Curativo eu tenho: é a última caixa.', 'We’re out of painkillers. We’re out of saline. Bandages I do have: it’s the last box.', 'Se acabó la dipirona. Se acabó el suero. Curitas sí tengo: es la última caja.'];
export const RAIO_X: Txt = ['Quebrado. Desde março. E nem diz de que ano.', 'Broken. Since March. It doesn’t even say which year.', 'Rota. Desde marzo. Y ni dice de qué año.'];
/** Those who wait: women, then men. */
export const ESPERA: [Voz, Txt][] = [
  ['freguesa', ['Cheguei aqui ainda era de noite. A noite de ontem.', 'It was still dark when I got here. Yesterday’s dark.', 'Cuando llegué todavía era de noche. La noche de ayer.']],
  ['fregues', ['Já li o cartaz da dengue quatro vezes. O mosquito morre no final.', 'I’ve read the dengue poster four times. The mosquito dies at the end.', 'Ya leí el cartel del dengue cuatro veces. El mosquito muere al final.']],
  ['freguesa', ['A minha dor já passou. Agora o que dói é a cadeira.', 'My pain is gone. Now it’s the chair that hurts.', 'El dolor ya se me pasó. Ahora lo que duele es la silla.']],
  ['fregues', ['Esse raio X aí já estava quebrado quando eu nasci.', 'That X-ray was already broken when I was born.', 'Esos rayos X ya estaban rotos cuando yo nací.']],
  ['freguesa', ['Se chamarem a G cento e doze, me acorda, viu?', 'If they call G one hundred and twelve, wake me up, will you?', 'Si llaman al G ciento doce, me despiertas, ¿sí?']],
  ['fregues', ['A minha senha é a P nove. Ninguém aqui sabe o que é P.', 'My ticket is P nine. Nobody here knows what P is.', 'Mi turno es el P nueve. Nadie aquí sabe qué es la P.']],
];
/** Everything that is recorded, for tools/voz. */
export const GRAVADAS: [Voz, string][] = [...Object.values(PAINEL).map((l): [Voz, string] => ['painel', l[0]]), ...Object.values(RECEPCAO).map((l): [Voz, string] => ['atendente', l[0]]), ...Object.values(TRIAGEM).map((l): [Voz, string] => ['enfermeiro', l[0]]), ...Object.values(MEDICA).map((l): [Voz, string] => ['medica', l[0]]), ['motorista', FARMACIA[0]], ...ESPERA.map(([v, l]): [Voz, string] => [v, l[0]])];
